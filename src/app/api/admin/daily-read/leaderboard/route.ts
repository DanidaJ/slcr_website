import { requireAdmin } from "@/lib/auth";
import { dayKey } from "@/lib/daily-read/game";
import { clearScores, readScores } from "@/lib/daily-read/leaderboard";
import { SHOW_DAILY_READ } from "@/lib/gameFlags";

export async function GET() {
  if (!SHOW_DAILY_READ) return new Response(null, { status: 404 });
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const day = dayKey(new Date());
  return Response.json(
    { day, scores: await readScores(day, true) },
    {
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}

export async function DELETE(request: Request) {
  if (!SHOW_DAILY_READ) return new Response(null, { status: 404 });
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const day = dayKey(new Date());
  if (new URL(request.url).searchParams.get("day") !== day) {
    return Response.json(
      { error: "The day has changed. Refresh before resetting scores." },
      { status: 409 },
    );
  }
  return Response.json({ ok: true, deleted: await clearScores(day) });
}
