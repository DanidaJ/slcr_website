import type { NextRequest } from "next/server";
import { getDb } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/auth";
import { slugExists } from "@/lib/data/workshops";
import { uniqueSlug } from "@/lib/slug";
import { readWorkshopWrite } from "@/lib/workshopWrite";
import type { Workshop } from "@/lib/types";

export const dynamic = "force-dynamic";

const COLLECTION = "workshops";

/** Public — list workshops, newest publish date first. */
export async function GET() {
  const db = await getDb();
  const docs = await db
    .collection(COLLECTION)
    .find({})
    .sort({ publishedAt: -1, createdAt: -1 })
    .toArray();

  const workshops = docs.map(({ _id, ...rest }) => ({
    _id: _id.toString(),
    ...rest,
  }));

  return Response.json({ workshops });
}

/** Admin — publish a workshop. */
export async function POST(request: NextRequest) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  let body: Partial<Workshop>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = await readWorkshopWrite(body);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  const now = new Date().toISOString();
  const slug = await uniqueSlug(parsed.value.title, slugExists);
  const { thumbnailKey, ...fields } = parsed.value;
  const doc: Omit<Workshop, "_id"> = {
    ...fields,
    ...(thumbnailKey ? { thumbnailKey } : {}),
    slug,
    createdAt: now,
    updatedAt: now,
  };

  const db = await getDb();
  const result = await db.collection(COLLECTION).insertOne(doc);

  return Response.json(
    { workshop: { _id: result.insertedId.toString(), ...doc } },
    { status: 201 }
  );
}
