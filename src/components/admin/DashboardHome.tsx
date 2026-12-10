import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Loading, ErrorState } from "@/components/site/States";
import { bnDate, bnNum } from "@/lib/bn";
import { useAdminBadges, useNotifications } from "./NotificationsBell";
import { loadAudit } from '@/lib/audit-query';
import { auditSummary } from '@/lib/audit-display';

export function DashboardHome({ userId, isSuper, email, onOpen }: { userId: string; isSuper: boolean; email: string | undefined; onOpen: (section: string) => void }) {
  const badges = useAdminBadges(userId, isSuper);
  const activity = useQuery({
    queryKey: ["admin-recent-activity"],
    enabled: isSuper,
    queryFn: () => loadAudit(8),
  });
  const notifications = useNotifications(userId);
  const unread = { data: notifications.data?.unread };

  const tasks = [
    { label: "নতুন অভিযোগ", count: badges.data?.complaints, section: "complaints" },
    { label: "নতুন প্রশ্ন", count: badges.data?.questions, section: "questions" },
    ...(isSuper ? [{ label: "পর্যালোচনার সুপারিশ", count: badges.data?.reviews, section: "complaints" }] : []),
    { label: "আমার ন্যস্ত অভিযোগ", count: badges.data?.assigned, section: "complaints" },
  ].filter((t) => (t.count ?? 0) > 0);

  const quick = [
    { label: "অভিযোগ দেখুন", section: "complaints" },
    { label: "প্রশ্নের উত্তর", section: "questions" },
    ...(isSuper ? [
      { label: "নতুন ঘোষণা", section: "announcements" },
      { label: "হোমপেজ সম্পাদনা", section: "homepage" },
      { label: "ওয়েবসাইট নিয়ন্ত্রণ", section: "controls" },
    ] : []),
  ];

  return (
    <div className="space-y-6 py-4">
      <div className="rounded-xl border bg-card p-5">
        <p className="font-display text-xl font-bold text-primary-deep">স্বাগতম</p>
        <p className="text-sm text-muted-foreground">{email} · {unread.data ? <>{bnNum(unread.data)}টি অপঠিত নোটিফিকেশন</> : "কোনো অপঠিত নোটিফিকেশন নেই"}</p>
      </div>

      <section>
        <h3 className="mb-2 font-semibold">মুলতুবি কাজ</h3>
        {tasks.length ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {tasks.map((t) => (
              <button key={t.label} onClick={() => onOpen(t.section)} className="flex items-center justify-between rounded-xl border bg-card p-4 text-left hover:bg-muted">
                <span className="text-sm font-medium">{t.label}</span>
                <span className="rounded-full bg-signal px-2.5 py-0.5 text-xs font-bold text-signal-foreground">{bnNum(t.count ?? 0)}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed bg-card p-4 text-center text-sm text-muted-foreground">এই মুহূর্তে কোনো মুলতুবি কাজ নেই।</p>
        )}
      </section>

      <section>
        <h3 className="mb-2 font-semibold">দ্রুত কাজ</h3>
        <div className="flex flex-wrap gap-2">
          {quick.map((q) => (
            <button key={q.section + q.label} onClick={() => onOpen(q.section)} className="rounded-full border bg-card px-4 py-2 text-sm hover:bg-muted">{q.label}</button>
          ))}
        </div>
      </section>

      {isSuper && (
        <section>
          <h3 className="mb-2 font-semibold">সাম্প্রতিক কার্যক্রম</h3>
          {activity.isLoading ? <Loading rows={3} /> : activity.isError ? <ErrorState onRetry={() => activity.refetch()} /> : (
            <ul className="divide-y rounded-xl border bg-card text-sm">
              {activity.data?.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-2 px-4 py-2.5">
                  <span className="min-w-0 truncate">{auditSummary(a.action, a.table_name)} · {a.actor.name || a.actor.email || 'সিস্টেম / অতিথি'}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{bnDate(a.created_at)}</span>
                </li>
              ))}
              {!activity.data?.length && <li className="px-4 py-6 text-center text-muted-foreground">এখনো কোনো কার্যক্রম নেই।</li>}
            </ul>
          )}
        </section>
      )}

      <p className="text-xs text-muted-foreground">পাবলিক সাইট দেখতে <Link to="/" className="underline">হোমপেজে যান</Link>।</p>
    </div>
  );
}
