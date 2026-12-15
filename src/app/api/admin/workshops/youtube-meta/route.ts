import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { fetchYouTubeMeta } from "@/lib/youtube";

export const dynamic = "force-dynamic";

/** Admin — fill title, channel, and thumbnail from a YouTube link. */
export async function POST(request: NextRequest) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  let url = "";
  try {
    const body = await request.json();
    url = typeof body.url === "string" ? body.url : "";
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  const meta = await fetchYouTubeMeta(url);
  if (!meta) {
    return Response.json(
      { error: "Enter a YouTube video link." },
      { status: 400 }
    );
  }

  return Response.json(meta);
}
