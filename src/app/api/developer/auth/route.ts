import type { NextRequest } from "next/server";
import {
  checkDeveloperPassword,
  clearDeveloperCookie,
  isDeveloperPortalConfigured,
  setDeveloperCookie,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Slows down password guessing; serverless has no shared memory for lockouts. */
const FAILED_LOGIN_DELAY_MS = 1000;

/** Developer portal sign-in. */
export async function POST(request: NextRequest) {
  if (!isDeveloperPortalConfigured()) {
    return Response.json({ error: "Developer portal is not configured" }, { status: 503 });
  }

  let password = "";
  try {
    ({ password = "" } = await request.json());
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (typeof password !== "string" || !checkDeveloperPassword(password)) {
    await new Promise((r) => setTimeout(r, FAILED_LOGIN_DELAY_MS));
    return Response.json({ error: "Incorrect password" }, { status: 401 });
  }

  await setDeveloperCookie();
  return Response.json({ ok: true });
}

/** Sign out. */
export async function DELETE() {
  await clearDeveloperCookie();
  return Response.json({ ok: true });
}
