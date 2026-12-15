/**
 * Weekly maintenance report — gathers the past 7 days of activity and builds
 * an email for the developers to review and forward to the client.
 *
 * Sections:
 *   1. Website traffic   — Vercel Web Analytics API
 *   2. Member approvals  — MongoDB `members` collection
 *   3. Work done         — GitHub commits on the default branch
 *
 * Every section is fetched independently; if one source fails (bad token,
 * API down) the report still goes out with that section marked unavailable.
 *
 * Report weeks run Friday 00:00 UTC → Thursday 23:59 UTC, matching the
 * Friday-morning cron. Developers can override the "Work completed" list
 * per week in the developer portal (/developer/report); saved overrides live
 * in the `developer_reports` collection and are used by the email too.
 *
 * ─── Environment ────────────────────────────────────────────────────────
 *   REPORT_EMAIL_TO=you@example.com        # comma-separated recipients
 *   VERCEL_API_TOKEN=...                   # vercel.com/account/settings/tokens
 *   VERCEL_PROJECT_ID=prj_...              # Project → Settings → General
 *   VERCEL_TEAM_ID=team_...                # optional; only if the API asks for it
 *   GITHUB_REPO=DanidaJ/slcr_website       # owner/name
 *   GITHUB_TOKEN=...                       # optional; needed if the repo goes private
 */

import { getDb } from "@/lib/mongodb";
import type {
  Commit,
  Members,
  Section,
  Traffic,
  WeeklyReport,
} from "@/lib/weeklyReportRender";

export { renderWeeklyReport } from "@/lib/weeklyReportRender";
export type { WeeklyReport } from "@/lib/weeklyReportRender";

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;
/** Report weeks start on Friday (getUTCDay() === 5). */
const WEEK_START_DAY = 5;

export type Period = { since: Date; until: Date };

/* ─── Report weeks ─────────────────────────────────────────────────────── */

/** 00:00 UTC of the Friday that starts the report week containing `t`. */
function weekStartOf(t: number): number {
  const d = new Date(t);
  const midnight = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const daysBack = (d.getUTCDay() - WEEK_START_DAY + 7) % 7;
  return midnight - daysBack * DAY_MS;
}

/** A week's id: its Friday start date, e.g. "2026-12-04". */
export function weekIdOf(period: Period): string {
  return period.since.toISOString().slice(0, 10);
}

/**
 * The report week to show. With no `weekId`, the most recently *completed*
 * Fri–Thu week — what the Friday cron emails. A `weekId` (any date inside
 * the week) selects that week; future weeks clamp to the current one.
 * Aligned to UTC midnight so Vercel's daily buckets (UTC) line up.
 */
export function reportPeriod(weekId?: string | null, now = new Date()): Period {
  const current = weekStartOf(now.getTime());
  let start = current - WEEK_MS;
  const requested = weekId && /^\d{4}-\d{2}-\d{2}$/.test(weekId) ? Date.parse(`${weekId}T00:00:00Z`) : NaN;
  if (!Number.isNaN(requested)) start = Math.min(weekStartOf(requested), current);
  return { since: new Date(start), until: new Date(start + WEEK_MS - 1) };
}

export function shiftWeek(period: Period, weeks: number): Period {
  const since = period.since.getTime() + weeks * WEEK_MS;
  return { since: new Date(since), until: new Date(since + WEEK_MS - 1) };
}

/* ─── Developer-edited work items ──────────────────────────────────────── */

const REPORTS = "developer_reports";
const MAX_ITEMS = 100;
const MAX_ITEM_LENGTH = 1000;

type SavedReport = { _id: string; workItems: string[]; updatedAt: string };

/** Saved "Work completed" items for a week, or null if never edited. */
export async function getSavedWorkItems(weekId: string): Promise<string[] | null> {
  const db = await getDb();
  const doc = await db.collection<SavedReport>(REPORTS).findOne({ _id: weekId });
  return doc ? doc.workItems : null;
}

/** Trim, drop blanks and cap sizes. Returns null if the input isn't a string array. */
export function cleanWorkItems(input: unknown): string[] | null {
  if (!Array.isArray(input) || !input.every((x) => typeof x === "string")) return null;
  return (input as string[])
    .map((x) => x.trim().slice(0, MAX_ITEM_LENGTH))
    .filter(Boolean)
    .slice(0, MAX_ITEMS);
}

export async function saveWorkItems(weekId: string, workItems: string[]): Promise<void> {
  const db = await getDb();
  await db
    .collection<SavedReport>(REPORTS)
    .updateOne(
      { _id: weekId },
      { $set: { workItems, updatedAt: new Date().toISOString() } },
      { upsert: true }
    );
}

export async function clearSavedWorkItems(weekId: string): Promise<void> {
  const db = await getDb();
  await db.collection<SavedReport>(REPORTS).deleteOne({ _id: weekId });
}

/* ─── Building ─────────────────────────────────────────────────────────── */

async function section<T>(fn: () => Promise<T>): Promise<Section<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (err) {
    console.error("[weekly-report]", err);
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function buildWeeklyReport(period = reportPeriod()): Promise<WeeklyReport> {
  const [traffic, members, commits] = await Promise.all([
    section(() => fetchTraffic(period)),
    section(() => fetchMembers(period)),
    section(() => fetchCommits(period)),
  ]);
  return {
    period: { since: period.since.toISOString(), until: period.until.toISOString() },
    traffic,
    members,
    commits,
  };
}

/* ─── Vercel Web Analytics ─────────────────────────────────────────────── */

type VisitsRow = { pageviews: number; visitors: number } & Record<string, unknown>;

async function vercelQuery<T>(
  path: "count" | "aggregate",
  params: Record<string, string>
): Promise<T> {
  const token = process.env.VERCEL_API_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;
  if (!token || !projectId) {
    throw new Error("VERCEL_API_TOKEN / VERCEL_PROJECT_ID not set");
  }
  const qs = new URLSearchParams({ projectId, ...params });
  if (process.env.VERCEL_TEAM_ID) qs.set("teamId", process.env.VERCEL_TEAM_ID);

  const res = await fetch(
    `https://api.vercel.com/v1/query/web-analytics/visits/${path}?${qs}`,
    { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }
  );
  if (!res.ok) {
    throw new Error(`Vercel Analytics API ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
  const json = (await res.json()) as { data: T };
  return json.data;
}

async function fetchTraffic({ since, until }: Period): Promise<Traffic> {
  // The current (in-progress) week ends in the future; only ask up to now.
  const end = Math.min(until.getTime(), Date.now());
  const range = { since: String(since.getTime()), until: String(end) };
  const span = until.getTime() - since.getTime();
  const prevRange = {
    since: String(since.getTime() - span),
    until: String(since.getTime() - 1),
  };
  const top = (by: string) => vercelQuery<VisitsRow[]>("aggregate", { ...range, by, limit: "5" });

  const [current, previous, daily, pages, countries, referrers] = await Promise.all([
    vercelQuery<VisitsRow>("count", range),
    vercelQuery<VisitsRow>("count", prevRange),
    vercelQuery<VisitsRow[]>("aggregate", { ...range, by: "day" }),
    top("requestPath"),
    top("country"),
    top("referrerHostname"),
  ]);

  // Drop the API's catch-all "Others" bucket and sort by views, highest first.
  const rows = (list: VisitsRow[], key: string, label = (v: string) => v) =>
    list
      .filter((r) => r[key] !== "Others")
      .sort((a, b) => b.pageviews - a.pageviews)
      .map((r) => ({ label: label(String(r[key] ?? "")) || "(direct)", pageviews: r.pageviews }));

  return {
    pageviews: current.pageviews,
    visitors: current.visitors,
    prevPageviews: previous.pageviews,
    prevVisitors: previous.visitors,
    daily: daily.map((r) => ({
      date: String(r.timestamp),
      pageviews: r.pageviews,
      visitors: r.visitors,
    })),
    topPages: rows(pages, "requestPath"),
    topCountries: rows(countries, "country", countryName),
    topReferrers: rows(referrers, "referrerHostname"),
  };
}

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

function countryName(code: string): string {
  try {
    return code ? (regionNames.of(code) ?? code) : "";
  } catch {
    return code;
  }
}

/* ─── Members ──────────────────────────────────────────────────────────── */

async function fetchMembers({ since, until }: Period): Promise<Members> {
  const db = await getDb();
  const members = db.collection("members");
  const sinceIso = since.toISOString();
  const untilIso = until.toISOString();

  const [pendingDocs, newRegistrations, approvedThisWeek, totalActive] = await Promise.all([
    members
      .find({ status: "pending" }, { projection: { name: 1, email: 1, createdAt: 1 } })
      .sort({ createdAt: 1 })
      .toArray(),
    members.countDocuments({ createdAt: { $gte: sinceIso, $lte: untilIso } }),
    members.countDocuments({ approvedAt: { $gte: sinceIso, $lte: untilIso } }),
    members.countDocuments({ status: "active" }),
  ]);

  const pending = pendingDocs.map((m) => {
    const appliedAt = typeof m.createdAt === "string" ? m.createdAt : "";
    const t = Date.parse(appliedAt);
    return {
      name: typeof m.name === "string" ? m.name : "(no name)",
      email: typeof m.email === "string" ? m.email : "",
      appliedAt,
      daysWaiting: Number.isNaN(t) ? 0 : Math.floor((Date.now() - t) / DAY_MS),
    };
  });

  return { pending, newRegistrations, approvedThisWeek, totalActive };
}

/* ─── GitHub commits ───────────────────────────────────────────────────── */

async function fetchCommits({ since, until }: Period): Promise<Commit[]> {
  const repo = process.env.GITHUB_REPO;
  if (!repo) throw new Error("GITHUB_REPO not set");

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "weekly-report",
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  const qs = new URLSearchParams({
    since: since.toISOString(),
    until: until.toISOString(),
    per_page: "100",
  });
  const res = await fetch(`https://api.github.com/repos/${repo}/commits?${qs}`, {
    headers,
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`GitHub API ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }

  type GhCommit = {
    sha: string;
    html_url: string;
    parents: unknown[];
    commit: { message: string; author: { name: string; date: string } };
  };
  const list = (await res.json()) as GhCommit[];

  return list
    .filter((c) => c.parents.length < 2) // skip merge commits
    .map((c) => ({
      sha: c.sha.slice(0, 7),
      message: c.commit.message.split("\n")[0],
      author: c.commit.author.name,
      date: c.commit.author.date,
      url: c.html_url,
    }));
}
