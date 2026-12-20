import { SHOW_DAILY_READ } from "./gameFlags";

export type AdminNavItem = {
  label: string;
  href: string;
  description: string;
};

export type AdminNavGroup = {
  label: string;
  items: AdminNavItem[];
};

/** Shared admin destinations for the navbar menu and the /admin hub. */
export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    label: "People",
    items: [
      {
        label: "Members",
        href: "/admin/members",
        description: "Manage accounts and applications",
      },
      {
        label: "Member Directory",
        href: "/member-portal/members",
        description: "Browse the college directory",
      },
    ],
  },
  {
    label: "Inbox",
    items: [
      {
        label: "Messages",
        href: "/admin/messages",
        description: "Send messages to members",
      },
      {
        label: "Public Messages",
        href: "/admin/public-messages",
        description: "Contact form inbox",
      },
      {
        label: "Correspondence",
        href: "/admin/correspondence",
        description: "Member correspondence",
      },
      {
        label: "Newsletters",
        href: "/admin/newsletters",
        description: "Publish college newsletters",
      },
    ],
  },
  {
    label: "Site",
    items: [
      {
        label: "News & Events",
        href: "/admin/news-events",
        description: "Manage news and events",
      },
      {
        label: "Workshops",
        href: "/admin/workshops",
        description: "Manage workshops",
      },
      {
        label: "Home Announcement",
        href: "/admin/home-announcement",
        description: "Homepage banner",
      },
      {
        label: "Past Sessions",
        href: "/admin/past-sessions",
        description: "Archive of academic sessions",
      },
      {
        label: "Fellowship",
        href: "/admin/fellowship",
        description: "Fellowship documents",
      },
      {
        label: "Game Leaderboards",
        href: "/admin/puzzle-leaderboard",
        description: SHOW_DAILY_READ ? "Portrait Puzzle and Daily Read scores" : "Portrait Puzzle scores",
      },
    ],
  },
];

export function adminNavBadge(
  href: string,
  unread: { correspondence: number; publicMessages: number }
): number {
  if (href === "/admin/correspondence") return unread.correspondence;
  if (href === "/admin/public-messages") return unread.publicMessages;
  return 0;
}
