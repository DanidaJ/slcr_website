import type { NextRequest } from "next/server";
import { SHOW_DAILY_READ } from "@/lib/gameFlags";

async function handle(request: NextRequest) {
  if (!SHOW_DAILY_READ) return new Response(null, { status: 404 });
  try {
    const { play } = await import("@/lib/daily-read/server");
    const response = await play(request);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (error) {
    console.error("Daily Read unavailable", error);
    return Response.json({ error: "Daily Read is unavailable. Please retry." }, { status: 503 });
  }
}

export { handle as GET, handle as POST };
