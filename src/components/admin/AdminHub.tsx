import Link from "next/link";
import {
  Award,
  BookUser,
  CalendarDays,
  GraduationCap,
  History,
  Inbox,
  Mail,
  Megaphone,
  MessagesSquare,
  Newspaper,
  Trophy,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  ADMIN_NAV_GROUPS,
  adminNavBadge,
} from "@/lib/admin-nav";

const ITEM_ICONS: Record<string, LucideIcon> = {
  "/admin/members": Users,
  "/member-portal/members": BookUser,
  "/admin/messages": Mail,
  "/admin/public-messages": Inbox,
  "/admin/correspondence": MessagesSquare,
  "/admin/newsletters": Newspaper,
  "/admin/news-events": CalendarDays,
  "/admin/workshops": GraduationCap,
  "/admin/home-announcement": Megaphone,
  "/admin/past-sessions": History,
  "/admin/fellowship": Award,
  "/admin/puzzle-leaderboard": Trophy,
};

type AdminHubProps = {
  correspondenceUnread: number;
  publicMessagesUnread: number;
};

function unreadLabel(count: number) {
  return count === 1 ? "1 unread" : `${count} unread`;
}

export default function AdminHub({
  correspondenceUnread,
  publicMessagesUnread,
}: AdminHubProps) {
  const unread = {
    correspondence: correspondenceUnread,
    publicMessages: publicMessagesUnread,
  };
  const attention = [
    {
      href: "/admin/public-messages",
      label: "Public Messages",
      count: publicMessagesUnread,
    },
    {
      href: "/admin/correspondence",
      label: "Correspondence",
      count: correspondenceUnread,
    },
  ].filter((item) => item.count > 0);

  return (
    <div className="min-h-screen bg-surface pt-28">
      <div className="max-w-6xl mx-auto px-5 sm:px-6 py-6">
        <h1 className="font-heading text-2xl font-extrabold text-navy">Admin</h1>
        <p className="text-sm text-navy/50">
          College tools, grouped by the work they support
        </p>
      </div>

      <div className="max-w-6xl mx-auto px-5 sm:px-6 pb-12 space-y-8">
        {attention.length > 0 && (
          <section className="rounded-2xl border border-navy/10 bg-card p-5 sm:p-6 shadow-sm">
            <h2 className="font-heading text-lg font-extrabold text-navy">
              Needs attention
            </h2>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {attention.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center justify-between gap-3 rounded-xl border border-navy/10 bg-navy/[0.03] px-4 py-3 hover:border-gold/50 hover:bg-gold/5 transition-colors"
                >
                  <span className="text-sm font-semibold text-navy">
                    {item.label}
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="text-xs text-navy/55">
                      {unreadLabel(item.count)}
                    </span>
                    <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">
                      {item.count > 99 ? "99+" : item.count}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {ADMIN_NAV_GROUPS.map((group) => (
            <section
              key={group.label}
              className="rounded-2xl border border-navy/10 bg-card p-5 shadow-sm"
            >
              <h2 className="font-heading text-sm font-extrabold uppercase tracking-[0.18em] text-gold">
                {group.label}
              </h2>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
                {group.items.map((item) => {
                  const Icon = ITEM_ICONS[item.href] ?? Users;
                  const badge = adminNavBadge(item.href, unread);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="flex items-start gap-3 rounded-xl border border-navy/10 px-3.5 py-3 hover:border-gold/50 hover:bg-gold/5 transition-colors"
                    >
                      <span className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-navy text-gold">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-navy">
                            {item.label}
                          </span>
                          {badge > 0 && (
                            <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                              {badge > 99 ? "99+" : badge}
                            </span>
                          )}
                        </span>
                        <span className="mt-0.5 block text-xs text-navy/50">
                          {item.description}
                        </span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
