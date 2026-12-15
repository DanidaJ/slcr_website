import type { Metadata } from "next";
import type { ReactNode } from "react";

/**
 * Developer portal — for the maintenance team only. Deliberately not linked
 * from the site, not in the sitemap, and not listed in robots.txt (which is
 * public and would advertise the path); pages opt out of indexing instead.
 */
export const metadata: Metadata = {
  title: "Developer",
  robots: { index: false, follow: false, nocache: true },
};

export default function DeveloperLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-dvh bg-surface print:bg-white">{children}</div>;
}
