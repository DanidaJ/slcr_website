import { ObjectId } from "mongodb";
import type { NextRequest } from "next/server";
import { getDb } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/auth";
import { deleteObject, isR2Configured } from "@/lib/r2";
import { readWorkshopWrite } from "@/lib/workshopWrite";
import type { Workshop } from "@/lib/types";

export const dynamic = "force-dynamic";

const COLLECTION = "workshops";

async function removeThumbnail(key: string | undefined) {
  if (!key || !isR2Configured()) return;
  try {
    await deleteObject(key);
  } catch (err) {
    console.error("Failed to delete workshop thumbnail:", err);
  }
}

/** Admin — update a workshop. The public slug stays the same. */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  if (!ObjectId.isValid(id)) {
    return Response.json({ error: "Invalid id" }, { status: 400 });
  }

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

  const db = await getDb();
  const existing = await db
    .collection(COLLECTION)
    .findOne({ _id: new ObjectId(id) });
  if (!existing) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const { thumbnailKey: nextKey, ...fields } = parsed.value;
  if (existing.thumbnailKey && existing.thumbnailKey !== nextKey) {
    await removeThumbnail(existing.thumbnailKey);
  }

  const update = {
    ...fields,
    ...(nextKey ? { thumbnailKey: nextKey } : {}),
    updatedAt: new Date().toISOString(),
  };

  await db.collection(COLLECTION).updateOne(
    { _id: new ObjectId(id) },
    nextKey
      ? { $set: update }
      : { $set: update, $unset: { thumbnailKey: "" } }
  );

  return Response.json({ ok: true });
}

/** Admin — delete a workshop and its custom thumbnail, when one was uploaded. */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  if (!ObjectId.isValid(id)) {
    return Response.json({ error: "Invalid id" }, { status: 400 });
  }

  const db = await getDb();
  const doc = await db.collection(COLLECTION).findOne({ _id: new ObjectId(id) });
  if (!doc) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  await removeThumbnail(doc.thumbnailKey);
  await db.collection(COLLECTION).deleteOne({ _id: new ObjectId(id) });
  return Response.json({ ok: true });
}
