import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import english from "an-array-of-english-words/index.json";
import { getDb } from "@/lib/mongodb";
import { advance, dailyIndex, dayKey, evaluateGuess, type GameView, type Progress } from "./game";
import { dailyRuns, readScores } from "./leaderboard";
import { words, type Entry } from "./words";

const COOKIE = "slcr-daily-player";
const dictionary = new Set([
  ...english.filter((word) => /^[a-z]{4,7}$/.test(word)).map((word) => word.toUpperCase()),
  ...words.map(({ answer }) => answer),
  ...`AXIAL APICAL BONE BRONCHI CALYX CAUDATE CHIASM CORONAL DICOM DURAL
      EDEMA FEMUR FLUORO GLIOMA ILEUM INTIMA KIDNEY LESION LOBAR LOBULE LUMBAR
      MEDULLA MENISCI MYELOMA OPTIC OVARY PELVIS PIXEL PLEURAL PORTAL
      RADIAL RENAL SACRUM SCAN SINUS SPLEEN THORAX TIBIA
      TUMOUR TUMOR UTERUS VENOUS VESSEL XRAY`.split(/\s+/),
]);

export async function play(request: NextRequest) {
  const posting = request.method === "POST";
  let body;
  if (posting) {
    if (!request.headers.get("content-type")?.startsWith("application/json")) {
      return NextResponse.json({ error: "Expected JSON." }, { status: 415 });
    }
    body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
  }

  const runs = await dailyRuns();
  const puzzles = (await getDb()).collection<Entry & { _id: string }>("daily_read_days");
  const now = new Date();
  const day = dayKey(now);
  const cookie = request.cookies.get(COOKIE)?.value;
  const player = cookie && /^[0-9a-f-]{36}$/.test(cookie) ? cookie : undefined;
  const stale = () => NextResponse.json(
    { error: "Your game changed. Reloading the latest board." }, { status: 409 }
  );
  if (posting && (!player || body.day !== day)) return stale();
  const id = player ?? crypto.randomUUID();
  const _id = `${day}:${id}`;

  // Snapshot the whole entry, including the clue, even across a midday deploy.
  const [puzzle, existing] = await Promise.all([
    puzzles.findOneAndUpdate(
      { _id: day },
      { $setOnInsert: words[dailyIndex(day, words.length)] },
      { upsert: true, returnDocument: "after" }
    ),
    runs.findOne({ _id }),
  ]);
  if (!puzzle) throw new Error("Daily puzzle unavailable");
  let progress: Progress = existing?.progress ?? { phase: "ranked", guesses: [], hintUsed: false };
  let revision = existing?.revision ?? 0;

  if (posting) {
    if (body.revision !== revision) return stale();
    const next = advance(progress, body.action, body.value, puzzle.answer, dictionary, now);
    if (typeof next === "string") return NextResponse.json({ error: next }, { status: 400 });
    const changes = { progress: next, attempts: next.guesses.length, revision: revision + 1 };
    if (existing) {
      const result = await runs.updateOne({ _id, revision }, { $set: changes });
      if (!result.matchedCount) return stale();
    } else {
      // The unique _id arbitrates two tabs making the first move concurrently.
      const result = await runs.updateOne({ _id }, {
        $setOnInsert: { ...changes, day, createdAt: now },
      }, { upsert: true });
      if (!result.upsertedCount) return stale();
    }
    progress = next;
    revision++;
  }

  const scores = await readScores(day);
  const finished = ["won", "practised", "revealed"].includes(progress.phase);
  const view: GameView = {
    day, revision, scores, category: puzzle.category, length: puzzle.answer.length,
    rows: progress.guesses.map((word) => ({ word, marks: evaluateGuess(puzzle.answer, word) })),
    phase: progress.phase, name: progress.name, cleared: progress.cleared,
    hint: progress.hintUsed ? puzzle.hint : undefined,
    ...(finished && { answer: puzzle.answer, explanation: puzzle.explanation }),
  };
  const response = NextResponse.json(view);
  if (!posting) {
    response.cookies.set(COOKIE, id, {
      httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
      path: "/api/daily-read", maxAge: 2 * 86400,
    });
  }
  return response;
}
