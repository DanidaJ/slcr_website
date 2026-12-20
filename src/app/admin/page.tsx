import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { getDb } from "@/lib/mongodb";
import { activeUnreadFilter } from "@/lib/message-query";
import AdminHub from "@/components/admin/AdminHub";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  if (!(await isAdmin())) {
    return {
      title: "Sri Lanka College of Radiologists",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: "Admin",
    robots: { index: false, follow: false },
  };
}

export default async function AdminHubPage() {
  if (!(await isAdmin())) notFound();

  let correspondenceUnread = 0;
  let publicMessagesUnread = 0;

  try {
    const db = await getDb();
    [correspondenceUnread, publicMessagesUnread] = await Promise.all([
      db.collection("correspondence").countDocuments(activeUnreadFilter()),
      db.collection("public_messages").countDocuments(activeUnreadFilter()),
    ]);
  } catch {
    // The hub remains usable if unread counts cannot be loaded.
  }

  return (
    <AdminHub
      correspondenceUnread={correspondenceUnread}
      publicMessagesUnread={publicMessagesUnread}
    />
  );
}
