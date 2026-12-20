import "server-only";
import { getDb } from "@/lib/mongodb";
import type { Progress, Score } from "./game";

interface Run {
  _id: string;
  day: string;
  revision: number;
  progress: Progress;
  attempts: number;
  createdAt: Date;
}

const ranking = {
  attempts: 1,
  "progress.hintUsed": 1,
  "progress.solvedAt": 1,
  _id: 1,
} as const;
const published = { "progress.name": { $exists: true } };

async function setup() {
  const db = await getDb();
  const runs = db.collection<Run>("daily_read_runs");
  await Promise.all([
    runs.createIndex({ createdAt: 1 }, { expireAfterSeconds: 7 * 86400 }),
    runs.createIndex(
      { day: 1, ...ranking },
      { partialFilterExpression: published },
    ),
  ]);
  return runs;
}

let collection: ReturnType<typeof setup> | undefined;

export function dailyRuns() {
  collection ??= setup().catch((error) => {
    collection = undefined;
    throw error;
  });
  return collection;
}

export async function readScores(
  day: string,
  admin = false,
): Promise<(Score & { createdAt?: string })[]> {
  const runs = await dailyRuns();
  const rows = await runs
    .find(
      { day, ...published },
      {
        projection: {
          _id: 0,
          attempts: 1,
          "progress.name": 1,
          "progress.hintUsed": 1,
          "progress.solvedAt": 1,
        },
        sort: ranking,
        limit: admin ? 0 : 10,
      },
    )
    .toArray();
  return rows.map(({ attempts, progress }) => ({
    attempts,
    name: progress.name!,
    hintUsed: progress.hintUsed,
    ...(admin && { createdAt: progress.solvedAt?.toISOString() }),
  }));
}

export async function clearScores(day: string) {
  const runs = await dailyRuns();
  // Removing a score must not grant another ranked attempt or allow reposting.
  const result = await runs.updateMany(
    { day, ...published },
    {
      $unset: { "progress.name": "" },
      $set: { "progress.cleared": true },
      $inc: { revision: 1 },
    },
  );
  return result.modifiedCount;
}
