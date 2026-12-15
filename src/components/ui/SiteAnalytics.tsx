"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

/** Internal pages that shouldn't count toward the site's visitor numbers. */
const UNTRACKED_PREFIXES = ["/developer"];

function beforeSend(event: BeforeSendEvent): BeforeSendEvent | null {
  const path = new URL(event.url).pathname;
  return UNTRACKED_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`)) ? null : event;
}

/** Vercel Web Analytics, minus the developer portal. */
export default function SiteAnalytics() {
  return <Analytics beforeSend={beforeSend} />;
}
