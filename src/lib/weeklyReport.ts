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
 * ─── Environment ────────────────────────────────────────────────────────
 *   REPORT_EMAIL_TO=you@example.com        # comma-separated recipients
 *   VERCEL_API_TOKEN=...                   # vercel.com/account/settings/tokens
 *   VERCEL_PROJECT_ID=prj_...              # Project → Settings → General
 *   VERCEL_TEAM_ID=team_...                # optional; only if the API asks for it
 *   GITHUB_REPO=DanidaJ/slcr_website       # owner/name
 *   GITHUB_TOKEN=...                       # optional; needed if the repo goes private
 */

import { getDb } from "@/lib/mongodb";

const DAY_MS = 24 * 60 * 60 * 1000;
const TIMEZONE = "Asia/Colombo";
/** Applications waiting longer than this are flagged for the admin. */
const STALE_PENDING_DAYS = 7;

export type Period = { since: Date; until: Date };

type Section<T> = { ok: true; data: T } | { ok: false; error: string };

type Traffic = {
  pageviews: number;
  visitors: number;
  prevPageviews: number;
  prevVisitors: number;
  daily: { date: string; pageviews: number; visitors: number }[];
  topPages: { label: string; pageviews: number }[];
  topCountries: { label: string; pageviews: number }[];
  topReferrers: { label: string; pageviews: number }[];
};

type PendingMember = { name: string; email: string; appliedAt: string; daysWaiting: number };

type Members = {
  pending: PendingMember[];
  newRegistrations: number;
  approvedThisWeek: number;
  totalActive: number;
};

type Commit = { sha: string; message: string; author: string; date: string; url: string };

export type WeeklyReport = {
  period: Period;
  traffic: Section<Traffic>;
  members: Section<Members>;
  commits: Section<Commit[]>;
};

/**
 * The last 7 full UTC days, e.g. run on a Friday it covers Fri–Thu of the
 * previous week. Aligned to UTC midnight so Vercel's daily buckets (UTC) line
 * up: exactly 7 rows, no partial days at either end.
 */
export function lastSevenDays(now = new Date()): Period {
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return { since: new Date(todayUtc - 7 * DAY_MS), until: new Date(todayUtc - 1) };
}

async function section<T>(fn: () => Promise<T>): Promise<Section<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (err) {
    console.error("[weekly-report]", err);
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function buildWeeklyReport(period = lastSevenDays()): Promise<WeeklyReport> {
  const [traffic, members, commits] = await Promise.all([
    section(() => fetchTraffic(period)),
    section(() => fetchMembers(period)),
    section(() => fetchCommits(period)),
  ]);
  return { period, traffic, members, commits };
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
  const range = { since: String(since.getTime()), until: String(until.getTime()) };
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

/* ─── Rendering ────────────────────────────────────────────────────────── */

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const fmtDate = (d: Date | string) =>
  new Date(d).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: TIMEZONE,
  });

const fmtDay = (d: string, withYear = false) =>
  new Date(d).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(withYear && { year: "numeric" }),
    timeZone: "UTC",
  });

const num = (n: number) => n.toLocaleString("en-US");

function change(current: number, previous: number): string {
  if (previous === 0) return current === 0 ? "no change" : "new";
  const pct = Math.round(((current - previous) / previous) * 100);
  return `${pct >= 0 ? "+" : ""}${pct}% vs previous week`;
}

/** Build subject, HTML and plain-text bodies from the same report. */
export function renderWeeklyReport(r: WeeklyReport) {
  const range = `${fmtDay(r.period.since.toISOString(), true)} – ${fmtDay(r.period.until.toISOString(), true)}`;
  const subject = `[DRAFT] SLCR website weekly report: ${range}`;

  const html: string[] = [];
  const text: string[] = [];

  const h = (title: string) => {
    html.push(`<h2 style="margin:28px 0 10px;font-size:16px;color:#0f1e3d;border-bottom:2px solid #d4af37;padding-bottom:4px">${esc(title)}</h2>`);
    text.push("", title.toUpperCase(), "-".repeat(title.length));
  };
  const p = (s: string, plain = s) => {
    html.push(`<p style="margin:0 0 10px;line-height:1.5">${s}</p>`);
    text.push(plain);
  };
  const unavailable = (error: string) =>
    p(
      `<em style="color:#b91c1c">Data unavailable: ${esc(error)}</em>`,
      `Data unavailable: ${error}`
    );
  const table = (headers: string[], rows: string[][]) => {
    const th = headers
      .map((x) => `<th style="text-align:left;padding:6px 8px;background:#f3f4f6;font-size:13px">${esc(x)}</th>`)
      .join("");
    const tr = rows
      .map(
        (row) =>
          `<tr>${row
            .map((c) => `<td style="padding:6px 8px;border-top:1px solid #e5e7eb;font-size:13px">${esc(c)}</td>`)
            .join("")}</tr>`
      )
      .join("");
    html.push(`<table style="border-collapse:collapse;width:100%;margin:0 0 12px">${th ? `<tr>${th}</tr>` : ""}${tr}</table>`);
    for (const row of rows) text.push(`  - ${row.join(" | ")}`);
  };

  html.push(
    `<div style="background:#fef3c7;border:1px solid #f59e0b;border-radius:8px;padding:10px 14px;font-size:13px;margin-bottom:16px">Draft generated automatically. Review, add anything not captured by commits, then forward.</div>`
  );
  text.push("DRAFT generated automatically. Review, then forward.", "");
  p(`Hi,`, "Hi,");
  p(
    `Here is the weekly update for the SLCR website for <strong>${range}</strong>.`,
    `Here is the weekly update for the SLCR website for ${range}.`
  );

  // 1. Members (first: it's the actionable one)
  h("Member approvals");
  if (!r.members.ok) unavailable(r.members.error);
  else {
    const m = r.members.data;
    const stale = m.pending.filter((x) => x.daysWaiting >= STALE_PENDING_DAYS);
    if (m.pending.length === 0) {
      p("✅ No member applications are awaiting approval.", "No member applications are awaiting approval.");
    } else {
      p(
        `⚠️ <strong>${m.pending.length}</strong> member application${m.pending.length === 1 ? " is" : "s are"} awaiting admin approval${stale.length ? `, ${stale.length} of them for more than ${STALE_PENDING_DAYS} days` : ""}. Please review them in the admin portal under Member Approval.`,
        `ACTION: ${m.pending.length} member application(s) awaiting admin approval${stale.length ? ` (${stale.length} waiting over ${STALE_PENDING_DAYS} days)` : ""}. Please review them in the admin portal.`
      );
      table(
        ["Name", "Email", "Applied", "Waiting"],
        m.pending.map((x) => [x.name, x.email, x.appliedAt ? fmtDate(x.appliedAt) : "", `${x.daysWaiting} days`])
      );
    }
    p(
      `New applications this week: <strong>${m.newRegistrations}</strong> · Approved this week: <strong>${m.approvedThisWeek}</strong> · Active members: <strong>${num(m.totalActive)}</strong>`,
      `New applications this week: ${m.newRegistrations} | Approved this week: ${m.approvedThisWeek} | Active members: ${m.totalActive}`
    );
  }

  // 2. Traffic
  h("Website traffic");
  if (!r.traffic.ok) unavailable(r.traffic.error);
  else {
    const t = r.traffic.data;
    p(
      `<strong>${num(t.pageviews)}</strong> page views (${change(t.pageviews, t.prevPageviews)}) from <strong>${num(t.visitors)}</strong> unique visitors (${change(t.visitors, t.prevVisitors)}).`,
      `${num(t.pageviews)} page views (${change(t.pageviews, t.prevPageviews)}) from ${num(t.visitors)} unique visitors (${change(t.visitors, t.prevVisitors)}).`
    );
    if (t.daily.length) {
      p("<strong>Daily</strong>", "Daily:");
      table(["Day", "Page views", "Visitors"], t.daily.map((d) => [fmtDay(d.date), num(d.pageviews), num(d.visitors)]));
    }
    const top = (title: string, column: string, rows: { label: string; pageviews: number }[]) => {
      if (!rows.length) return;
      p(`<strong>${title}</strong>`, `${title}:`);
      table([column, "Page views"], rows.map((x) => [x.label, num(x.pageviews)]));
    };
    top("Top pages", "Page", t.topPages);
    top("Top countries", "Country", t.topCountries);
    top("Top referrers", "Source", t.topReferrers);
  }

  // 3. Work done
  h("Work completed");
  if (!r.commits.ok) unavailable(r.commits.error);
  else if (r.commits.data.length === 0) {
    p("No code changes were deployed this week. Routine monitoring only.", "No code changes this week. Routine monitoring only.");
  } else {
    html.push(`<ul style="margin:0 0 12px;padding-left:20px;line-height:1.6">`);
    for (const c of r.commits.data) {
      html.push(`<li>${esc(c.message)} <span style="color:#6b7280;font-size:12px">(${esc(c.author)}, ${fmtDate(c.date)})</span></li>`);
      text.push(`  - ${c.message} (${c.author}, ${fmtDate(c.date)})`);
    }
    html.push(`</ul>`);
  }

  p("<br>Best regards,", "\nBest regards,");

  return {
    subject,
    html: `<div style="font-family:Inter,Arial,sans-serif;max-width:640px;margin:0 auto;color:#1f2937">${html.join("\n")}</div>`,
    text: text.join("\n"),
  };
}
