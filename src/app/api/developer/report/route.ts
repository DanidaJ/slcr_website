import type { NextRequest } from "next/server";
import { requireDeveloper } from "@/lib/auth";
import {
  cleanWorkItems,
  clearSavedWorkItems,
  reportPeriod,
  saveWorkItems,
  weekIdOf,
} from "@/lib/weeklyReport";

export const dynamic = "force-dynamic";

/** Accept only a real report-week id (its Friday start date). */
function validWeek(week: unknown): string | null {
  if (typeof week !== "string") return null;
  return weekIdOf(reportPeriod(week)) === week ? week : null;
}

/** Save the edited "Work completed" list for a week. */
export async function PUT(request: NextRequest) {
  const denied = await requireDeveloper();
  if (denied) return denied;

  let body: { week?: unknown; workItems?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  const week = validWeek(body.week);
  const workItems = cleanWorkItems(body.workItems);
  if (!week || !workItems) {
    return Response.json({ error: "Expected { week, workItems: string[] }" }, { status: 400 });
  }

  await saveWorkItems(week, workItems);
  return Response.json({ ok: true, workItems });
}

/** Discard edits for a week, going back to the commit list. */
export async function DELETE(request: NextRequest) {
  const denied = await requireDeveloper();
  if (denied) return denied;

  const week = validWeek(request.nextUrl.searchParams.get("week"));
  if (!week) return Response.json({ error: "Invalid week" }, { status: 400 });

  await clearSavedWorkItems(week);
  return Response.json({ ok: true });
}
