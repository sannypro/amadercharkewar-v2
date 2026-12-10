import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Bell, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { bnDate, bnNum } from "@/lib/bn";
import { notificationOptions, privateRefreshOptions, type NotificationSnapshot } from "@/lib/notification-policy";

const typeLabel: Record<string, string> = {
  complaint_new: "অভিযোগ", complaint_status: "অভিযোগ", message_new: "বার্তা", question_new: "প্রশ্ন",
  review_new: "পর্যালোচনা", assignment: "দায়িত্ব", feedback_new: "মতামত", system: "সিস্টেম",
};

async function readNotifications(): Promise<NotificationSnapshot> {
  const { data, error } = await supabase.rpc("notification_snapshot");
  if (error) throw error;
  return data as unknown as NotificationSnapshot;
}

/** One user-scoped cache entry feeds the bell, panel and dashboard. */
export function useNotifications(userId: string | undefined, poll = false) {
  return useQuery(notificationOptions(userId, readNotifications, poll));
}

export function NotificationsBell({ userId, onNavigate }: { userId: string; onNavigate?: (link: string | null) => void }) {
  const { data } = useNotifications(userId, true);
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();
  const unreadCount = data?.unread ?? 0;

  const bell = (
    <Button size="icon" variant="ghost" aria-label="নোটিফিকেশন" onClick={() => setOpen(true)} className="relative">
      <Bell className="size-5" />
      {unreadCount > 0 && (
        <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-signal text-[10px] font-bold text-signal-foreground">
          {bnNum(unreadCount > 99 ? 99 : unreadCount)}
        </span>
      )}
    </Button>
  );

  const panel = <NotificationPanel userId={userId} onClose={() => setOpen(false)} onNavigate={onNavigate} />;

  if (isMobile)
    return (
      <>
        {bell}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent side="bottom" className="flex max-h-[85vh] flex-col p-0">
            <SheetHeader className="flex-row items-center justify-between border-b px-4 py-3">
              <SheetTitle>নোটিফিকেশন</SheetTitle>
              <Button size="icon" variant="ghost" aria-label="বন্ধ করুন" onClick={() => setOpen(false)}><X className="size-5" /></Button>
            </SheetHeader>
            <div className="min-h-0 flex-1 overflow-y-auto">{panel}</div>
          </SheetContent>
        </Sheet>
      </>
    );

  return (
    <div className="relative">
      {bell}
      {open && (
        <>
          <button className="fixed inset-0 z-40 cursor-default" aria-label="বন্ধ করুন" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-50 mt-2 flex max-h-[70vh] w-96 max-w-[calc(100vw-2rem)] flex-col rounded-xl border bg-card shadow-lg">
            <div className="flex items-center justify-between border-b px-4 py-2">
              <p className="text-sm font-semibold">নোটিফিকেশন</p>
              <Button size="icon" variant="ghost" className="size-7" aria-label="বন্ধ করুন" onClick={() => setOpen(false)}><X className="size-4" /></Button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">{panel}</div>
          </div>
        </>
      )}
    </div>
  );
}

function NotificationPanel({ userId, onClose, onNavigate }: { userId: string; onClose: () => void; onNavigate: ((link: string | null) => void) | undefined }) {
  const qc = useQueryClient();
  const { data } = useNotifications(userId);
  const [filter, setFilter] = useState("unread");
  const all = data?.items ?? [];
  const unread = all.filter((n) => !n.read_at);
  const types = [...new Set(all.map((n) => n.type))];
  const list = filter === "all" ? all : filter === "unread" ? unread : all.filter((n) => n.type === filter);

  async function setRead(id: string, read: boolean) {
    await supabase.from("notifications").update({ read_at: read ? new Date().toISOString() : null }).eq("id", id);
    await Promise.all([qc.invalidateQueries({ queryKey: ["notifications", userId] }), qc.invalidateQueries({ queryKey: ["my-notifications", userId] })]);
  }
  async function markAll() {
    await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", userId).is("read_at", null);
    await Promise.all([qc.invalidateQueries({ queryKey: ["notifications", userId] }), qc.invalidateQueries({ queryKey: ["my-notifications", userId] })]);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-1 border-b px-3 py-2">
        {[["unread", `অপঠিত (${bnNum(data?.unread ?? 0)})`], ["all", "সব"], ...types.map((t) => [t, typeLabel[t] ?? t] as const)].map(([v, l]) => (
          <button key={v} onClick={() => setFilter(v as string)} className={`rounded-full px-2.5 py-1 text-xs ${filter === v ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{l}</button>
        ))}
        {unread.length > 0 && <Button size="sm" variant="ghost" className="ml-auto h-7 text-xs" onClick={markAll}>সব পঠিত</Button>}
      </div>
      <ul className="divide-y">
        {list.map((n) => (
          <li key={n.id} className={`px-4 py-3 ${n.read_at ? "opacity-60" : ""}`}>
            <button className="w-full text-left" onClick={() => { setRead(n.id, true); if (n.link) { onClose(); onNavigate?.(n.link); } }}>
              <div className="flex items-start justify-between gap-2">
                <p className="min-w-0 font-medium leading-snug">{n.title}</p>
                <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium">{typeLabel[n.type] ?? n.type}</span>
              </div>
              {n.body && <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-muted-foreground">{n.body}</p>}
              <p className="mt-1 text-xs text-muted-foreground">{bnDate(n.created_at)}</p>
            </button>
            <button className="mt-1 text-xs text-primary underline" onClick={() => setRead(n.id, !n.read_at)}>
              {n.read_at ? "অপঠিত চিহ্নিত" : "পঠিত চিহ্নিত"}
            </button>
          </li>
        ))}
        {!list.length && <li className="px-4 py-8 text-center text-sm text-muted-foreground">এই তালিকায় কোনো নোটিফিকেশন নেই।</li>}
      </ul>
    </div>
  );
}

export function useAdminBadges(userId: string | undefined, isSuper: boolean) {
  return useQuery({
    ...privateRefreshOptions,
    queryKey: ["admin-badges", userId, isSuper],
    enabled: !!userId,
    refetchInterval: 30_000,
    queryFn: async () => {
      const count = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;
      const newComplaints = count(supabase.from("complaints").select("id", { count: "exact", head: true }).eq("status", "submitted").is("deleted_at", null));
      const newQuestions = count(supabase.from("questions").select("id", { count: "exact", head: true }).eq("status", "new"));
      const reviews = isSuper ? count(supabase.from("complaint_reviews").select("id", { count: "exact", head: true })) : Promise.resolve(0);
      const assigned = count(supabase.from("complaints").select("id", { count: "exact", head: true }).eq("assigned_to", userId!).is("deleted_at", null));
      return {
        complaints: await newComplaints,
        questions: await newQuestions,
        reviews: await reviews,
        assigned: await assigned,
      };
    },
  });
}
