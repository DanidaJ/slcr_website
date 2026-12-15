import type { Metadata } from "next";
import { isAdmin } from "@/lib/auth";
import AdminAccessRestricted from "@/components/admin/AdminAccessRestricted";
import WorkshopManager from "@/components/admin/WorkshopManager";

export const metadata: Metadata = {
  title: "Workshops Admin",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminWorkshopsPage() {
  const authed = await isAdmin();
  return authed ? <WorkshopManager /> : <AdminAccessRestricted />;
}
