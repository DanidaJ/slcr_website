import { getDb } from "@/lib/mongodb";
import type { Workshop } from "@/lib/types";

const COLLECTION = "workshops";

type WorkshopDoc = Omit<Workshop, "_id"> & { _id: import("mongodb").ObjectId };

function serialize(doc: WorkshopDoc): Workshop {
  const { _id, ...rest } = doc;
  return { _id: _id.toString(), ...rest };
}

/** Public read — newest publish date first. */
export async function getWorkshops(): Promise<Workshop[]> {
  const db = await getDb();
  const docs = await db
    .collection<WorkshopDoc>(COLLECTION)
    .find({})
    .sort({ publishedAt: -1, createdAt: -1 })
    .toArray();
  return docs.map(serialize);
}

export async function getWorkshopBySlug(slug: string): Promise<Workshop | null> {
  const db = await getDb();
  const doc = await db.collection<WorkshopDoc>(COLLECTION).findOne({ slug });
  return doc ? serialize(doc) : null;
}

export async function slugExists(slug: string): Promise<boolean> {
  const db = await getDb();
  const doc = await db
    .collection(COLLECTION)
    .findOne({ slug }, { projection: { _id: 1 } });
  return Boolean(doc);
}
