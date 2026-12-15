import type { NextRequest } from "next/server";
import {
  buildWeeklyReport,
  getSavedWorkItems,
  renderWeeklyReport,
  reportPeriod,
  weekIdOf,
} from "@/lib/weeklyReport";
import { sendInternalEmail } from "@/lib/email";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Weekly report — triggered by Vercel Cron (see vercel.json), which sends
 * `Authorization: Bearer $CRON_SECRET`. Can also be run by hand:
 *
 *   curl -H "Authorization: Bearer $CRON_SECRET" "$APP_URL/api/cron/weekly-report?preview=1"
 *
 * `?preview=1` returns the rendered HTML instead of emailing it.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const period = reportPeriod();
  // Work items saved in the developer portal for this week replace the raw
  // commit list. Failing to read them shouldn't block the email.
  const [report, workItems] = await Promise.all([
    buildWeeklyReport(period),
    getSavedWorkItems(weekIdOf(period)).catch(() => null),
  ]);
  const email = renderWeeklyReport(report, { workItems });

  if (request.nextUrl.searchParams.get("preview") === "1") {
    return new Response(email.html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
  }

  const to = process.env.REPORT_EMAIL_TO?.trim();
  if (!to) {
    return Response.json({ error: "REPORT_EMAIL_TO not set" }, { status: 500 });
  }

  const sent = await sendInternalEmail({ to, ...email });
  return Response.json(
    {
      sent,
      to,
      sections: {
        traffic: report.traffic.ok || report.traffic.error,
        members: report.members.ok || report.members.error,
        commits: report.commits.ok || report.commits.error,
      },
    },
    { status: sent ? 200 : 502 }
  );
}
