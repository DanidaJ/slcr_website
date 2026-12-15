/**
 * Weekly report rendering — pure functions with no server dependencies, so
 * the same output is used by the emailed draft (server) and by the live
 * preview / PDF export in the developer portal (browser).
 *
 * Data gathering lives in `weeklyReport.ts` (server only).
 */

const TIMEZONE = "Asia/Colombo";
/** Applications waiting longer than this are flagged for the admin. */
export const STALE_PENDING_DAYS = 7;

export type Section<T> = { ok: true; data: T } | { ok: false; error: string };

export type Traffic = {
  pageviews: number;
  visitors: number;
  prevPageviews: number;
  prevVisitors: number;
  daily: { date: string; pageviews: number; visitors: number }[];
  topPages: { label: string; pageviews: number }[];
  topCountries: { label: string; pageviews: number }[];
  topReferrers: { label: string; pageviews: number }[];
};

export type PendingMember = { name: string; email: string; appliedAt: string; daysWaiting: number };

export type Members = {
  pending: PendingMember[];
  newRegistrations: number;
  approvedThisWeek: number;
  totalActive: number;
};

export type Commit = { sha: string; message: string; author: string; date: string; url: string };

/** Plain, serializable report data (ISO date strings, no Date objects). */
export type WeeklyReport = {
  period: { since: string; until: string };
  traffic: Section<Traffic>;
  members: Section<Members>;
  commits: Section<Commit[]>;
};

export type RenderOptions = {
  /**
   * Developer-edited "Work completed" items. When given (even empty), they
   * replace the raw commit list.
   */
  workItems?: string[] | null;
  /**
   * "email" — the draft letter sent to the developers (default).
   * "document" — titled report for the developer portal and PDF export.
   */
  variant?: "email" | "document";
};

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

export function reportRange(r: WeeklyReport): string {
  return `${fmtDay(r.period.since, true)} – ${fmtDay(r.period.until, true)}`;
}

/** Build subject, HTML and plain-text bodies from the same report. */
export function renderWeeklyReport(r: WeeklyReport, options: RenderOptions = {}) {
  const { workItems, variant = "email" } = options;
  const range = reportRange(r);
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

  if (variant === "email") {
    html.push(
      `<div style="background:#fef3c7;border:1px solid #f59e0b;border-radius:8px;padding:10px 14px;font-size:13px;margin-bottom:16px">Draft generated automatically. Review, add anything not captured by commits, then forward.</div>`
    );
    text.push("DRAFT generated automatically. Review, then forward.", "");
    p(`Hi,`, "Hi,");
    p(
      `Here is the weekly update for the SLCR website for <strong>${range}</strong>.`,
      `Here is the weekly update for the SLCR website for ${range}.`
    );
  } else {
    html.push(
      `<div style="background:#0f1e3d;color:#fff;padding:18px 20px;border-radius:8px;margin-bottom:8px">` +
        `<div style="color:#d4af37;font-size:12px;letter-spacing:.08em;text-transform:uppercase;font-weight:600">Sri Lanka College of Radiologists</div>` +
        `<div style="font-size:20px;font-weight:700;margin-top:4px">Website weekly report</div>` +
        `<div style="font-size:13px;opacity:.8;margin-top:2px">${esc(range)}</div>` +
        `</div>`
    );
    text.push("SLCR website weekly report", range, "");
  }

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

  // 3. Work done — developer-edited items win over the raw commit list.
  h("Work completed");
  const noWork = () =>
    p("No code changes were deployed this week. Routine monitoring only.", "No code changes this week. Routine monitoring only.");
  const list = (items: { html: string; text: string }[]) => {
    html.push(`<ul style="margin:0 0 12px;padding-left:20px;line-height:1.6">`);
    for (const item of items) {
      html.push(`<li>${item.html}</li>`);
      text.push(`  - ${item.text}`);
    }
    html.push(`</ul>`);
  };

  if (workItems) {
    if (workItems.length === 0) noWork();
    else list(workItems.map((w) => ({ html: esc(w), text: w })));
  } else if (!r.commits.ok) {
    unavailable(r.commits.error);
  } else if (r.commits.data.length === 0) {
    noWork();
  } else {
    list(
      r.commits.data.map((c) => ({
        html: `${esc(c.message)} <span style="color:#6b7280;font-size:12px">(${esc(c.author)}, ${fmtDate(c.date)})</span>`,
        text: `${c.message} (${c.author}, ${fmtDate(c.date)})`,
      }))
    );
  }

  if (variant === "email") p("<br>Best regards,", "\nBest regards,");

  return {
    subject,
    html: `<div style="font-family:Inter,Arial,sans-serif;max-width:640px;margin:0 auto;color:#1f2937">${html.join("\n")}</div>`,
    text: text.join("\n"),
  };
}
