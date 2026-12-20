import type { ReactNode } from "react";
import Navbar from "@/components/layout/Navbar";
import { isAdmin } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const authed = await isAdmin();

  // Keep admin chrome off 404 and restricted screens for guests and members.
  if (!authed) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar transparentOnTop={false} />
      <main className="flex-1 flex flex-col">{children}</main>
    </div>
  );
}
