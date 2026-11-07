import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/mongodb";
import type { XrayScore } from "@/lib/types";

export const dynamic = "force-dynamic";

const COLLECTION = "xray_scores";

type ScoreDoc = Omit<XrayScore, "_id"> & {
  _id: import("mongodb").ObjectId;
};

/** Admin — every stored puzzle run, fastest first (the public view only shows the top 10). */
export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const db = await getDb();
  const rows = await db
    .collection<ScoreDoc>(COLLECTION)
    .find({}, { sort: { seconds: 1, createdAt: 1 } })
    .toArray();

  const scores: XrayScore[] = rows.map(({ _id, ...rest }) => ({
    _id: _id.toString(),
    ...rest,
  }));
  return Response.json({ scores });
}

/** Admin — wipe the leaderboard so everyone starts again. */
export async function DELETE() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const db = await getDb();
  const { deletedCount } = await db.collection(COLLECTION).deleteMany({});
  return Response.json({ ok: true, deleted: deletedCount });
}
