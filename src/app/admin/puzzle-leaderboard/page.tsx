import type { Metadata } from "next";
import { isAdmin } from "@/lib/auth";
import AdminAccessRestricted from "@/components/admin/AdminAccessRestricted";
import PuzzleLeaderboardManager from "@/components/admin/PuzzleLeaderboardManager";

export const metadata: Metadata = {
  title: "Puzzle Leaderboard — Admin",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminPuzzleLeaderboardPage() {
  const authed = await isAdmin();
  return authed ? <PuzzleLeaderboardManager /> : <AdminAccessRestricted />;
}
