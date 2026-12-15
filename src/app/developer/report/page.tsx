import { isDeveloper, isDeveloperPortalConfigured } from "@/lib/auth";
import {
  buildWeeklyReport,
  getSavedWorkItems,
  reportPeriod,
  shiftWeek,
  weekIdOf,
} from "@/lib/weeklyReport";
import DeveloperLogin from "@/components/developer/DeveloperLogin";
import ReportEditor from "@/components/developer/ReportEditor";

// Reads the session cookie and live data on every request.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export default async function DeveloperReportPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  if (!isDeveloperPortalConfigured() || !(await isDeveloper())) {
    return <DeveloperLogin />;
  }

  const { week } = await searchParams;
  const period = reportPeriod(typeof week === "string" ? week : null);
  const weekId = weekIdOf(period);
  const current = reportPeriod(new Date().toISOString().slice(0, 10));
  const inProgress = weekId === weekIdOf(current);

  const [report, savedItems] = await Promise.all([
    buildWeeklyReport(period),
    getSavedWorkItems(weekId),
  ]);

  return (
    <ReportEditor
      // Remount on week change so editor state resets to that week's data.
      key={weekId}
      report={report}
      weekId={weekId}
      savedItems={savedItems}
      prevWeekId={weekIdOf(shiftWeek(period, -1))}
      nextWeekId={inProgress ? null : weekIdOf(shiftWeek(period, 1))}
      inProgress={inProgress}
    />
  );
}
