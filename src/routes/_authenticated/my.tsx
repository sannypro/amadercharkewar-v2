import { useContent } from '@/lib/cms/ContentProvider';
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Container } from "@/components/site/SiteLayout";
import { meta } from "@/components/site/StaticPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OwnConversation } from "@/components/site/OwnConversation";
import { bnDate, bnNum, statusLabel } from "@/lib/bn";

export const Route = createFileRoute("/_authenticated/my")({
  head: ({ matches }) => { const values = matches[0]?.loaderData as Record<string,string> | undefined; const text = (key: string, fallback: string) => values?.[key] ?? fallback; return meta(text("routes.authenticated.my.001", "আমার ড্যাশবোর্ড"), text("routes.authenticated.my.002", "আপনার অভিযোগ, বার্তা ও নোটিফিকেশন।")); },
  component: MyDashboard,
});

function MyDashboard() { const text = useContent(); 
  const qc = useQueryClient();
  const me = useQuery({
    queryKey: ["me"],
    queryFn: async () => (await supabase.auth.getUser()).data.user,
  });
  const complaints = useQuery({
    queryKey: ["my-complaints", me.data?.id],
    enabled: !!me.data,
    queryFn: async () =>
      (await supabase.from("complaints").select("id, tracking_no, title, status, status_note, created_at, villages(name_bn)").eq("citizen_id", me.data?.id ?? "").order("created_at", { ascending: false })).data ?? [],
  });
  const notifications = useQuery({
    queryKey: ["my-notifications", me.data?.id],
    enabled: !!me.data,
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
    queryFn: async () =>
      (await supabase.from("notifications").select("id,type,title,body,link,read_at,created_at").eq("user_id", me.data?.id ?? "").order("created_at", { ascending: false }).limit(30)).data ?? [],
  });
  const unreadMsgs = useQuery({
    queryKey: ["my-unread-msgs", me.data?.id],
    enabled: !!me.data,
    queryFn: async () => {
      const { data,error } = await supabase.from("complaint_messages").select("complaint_id,created_at").neq("sender_type", "citizen");
      if(error)throw error;
      const {data: receipts}=await supabase.from("complaint_read_receipts").select("complaint_id,read_at").eq("user_id",me.data?.id??"");
      return (data??[]).filter(m=>m.created_at>((receipts??[]).find(r=>r.complaint_id===m.complaint_id)?.read_at??""));
    },
  });

  const [opened,setOpened] = useState<string|null>(null);
  const [linkTn, setLinkTn] = useState("");
  const [linkPin, setLinkPin] = useState("");
  const [linkBusy, setLinkBusy] = useState(false);

  async function linkComplaint(e: React.FormEvent) {
    e.preventDefault();
    setLinkBusy(true);
    const { data, error } = await supabase.rpc("link_complaint", { _tracking_no: linkTn, _pin: linkPin });
    setLinkBusy(false);
    if (error || !data) { toast.error("ট্র্যাকিং নম্বর বা পিন সঠিক নয়, অথবা অভিযোগটি অন্য অ্যাকাউন্টে যুক্ত।"); return; }
    toast.success("অভিযোগটি আপনার অ্যাকাউন্টে যুক্ত হয়েছে।");
    setLinkTn(""); setLinkPin("");
    qc.invalidateQueries({ queryKey: ["my-complaints", me.data?.id] });
  }

  async function markAllRead() {
    await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", me.data?.id ?? "").is("read_at", null);
    await Promise.all([qc.invalidateQueries({ queryKey: ["my-notifications", me.data?.id] }), qc.invalidateQueries({ queryKey: ["notifications", me.data?.id] })]);
  }

  if (!me.data) return <Container><p>{text("routes.authenticated.my.005", "লোড হচ্ছে…")}</p></Container>;
  const list = complaints.data ?? [];
  const unread = (notifications.data ?? []).filter((n) => !n.read_at);
  const active = list.filter((c) => !["resolved", "rejected", "archived"].includes(c.status));
  const resolved = list.filter((c) => c.status === "resolved");
  const msgCounts = (unreadMsgs.data ?? []).reduce<Record<string, number>>((acc, m) => { acc[m.complaint_id] = (acc[m.complaint_id] ?? 0) + 1; return acc; }, {});

  const stats: [string, number][] = [
    [text("routes.authenticated.my.006", "মোট অভিযোগ"), list.length],
    [text("routes.authenticated.my.007", "চলমান"), active.length],
    [text("routes.authenticated.my.008", "সমাধান হয়েছে"), resolved.length],
    [text("routes.authenticated.my.009", "অপঠিত নোটিফিকেশন"), unread.length],
  ];

  return (
    <Container>
      <h1 className="text-2xl font-bold">{text("routes.authenticated.my.010", "আমার ড্যাশবোর্ড")}</h1>
      <p className="text-sm text-muted-foreground">{me.data.email}</p>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map(([l, v]) => (
          <div key={l} className="rounded-xl border bg-card p-4">
            <p className="font-display text-3xl font-bold text-primary">{bnNum(v)}</p>
            <p className="text-sm text-muted-foreground">{l}</p>
          </div>
        ))}
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">{text("routes.authenticated.my.011", "আমার অভিযোগসমূহ")}</h2>
        {complaints.isLoading && <p className="mt-2 text-sm text-muted-foreground">{text("routes.authenticated.my.012", "লোড হচ্ছে…")}</p>}
        {!complaints.isLoading && list.length === 0 && (
          <p className="mt-2 rounded-xl border border-dashed bg-card p-6 text-center text-sm text-muted-foreground">
            {text("routes.authenticated.my.013", "এখনো কোনো অভিযোগ জমা পড়েনি। ")}<Link to="/complaints/new" className="text-primary underline">{text("routes.authenticated.my.014", "অভিযোগ করুন")}</Link>
          </p>
        )}
        <ul className="mt-3 space-y-2">
          {list.map((c) => (
            <li key={c.id} className="rounded-xl border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium">{c.title}</p>
                  <p className="text-xs text-muted-foreground"><span className="font-mono">{c.tracking_no}</span> · {c.villages?.name_bn} · {bnDate(c.created_at)}</p>
                </div>
                <div className="flex items-center gap-2">
                  {(msgCounts[c.id] ?? 0) > 0 && <span className="rounded-full bg-signal px-2 py-0.5 text-xs text-signal-foreground">{bnNum(msgCounts[c.id] ?? 0)} {text("routes.authenticated.my.015", " বার্তা")}</span>}
                  <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium">{statusLabel[c.status] ?? c.status}</span>
                </div>
              </div>
              {c.status_note && <p className="mt-2 text-sm text-muted-foreground">{c.status_note}</p>}
              <Button size="sm" variant="outline" className="mt-2" onClick={()=>setOpened(opened===c.id?null:c.id)}>{text("routes.authenticated.my.016", "বিস্তারিত ও বার্তা")}</Button>
              {opened===c.id&&<OwnConversation complaintId={c.id} userId={me.data?.id??""}/>}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">{text("routes.authenticated.my.017", "আগের অভিযোগ অ্যাকাউন্টে যুক্ত করুন")}</h2>
        <form onSubmit={linkComplaint} className="mt-2 grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-[1fr_160px_auto]">
          <div className="space-y-1"><Label>{text("routes.authenticated.my.018", "ট্র্যাকিং নম্বর")}</Label><Input value={linkTn} onChange={(e) => setLinkTn(e.target.value)} className="font-mono" placeholder={text("routes.authenticated.my.019", "CK-XXXXXX-XXXXXX")} /></div>
          <div className="space-y-1"><Label>{text("routes.authenticated.my.020", "গোপন পিন")}</Label><Input value={linkPin} onChange={(e) => setLinkPin(e.target.value)} type="password" inputMode="numeric" maxLength={8} /></div>
          <Button className="self-end" disabled={linkBusy || !linkTn || !linkPin}>{linkBusy ? text("routes.authenticated.my.021", "যাচাই হচ্ছে…") : text("routes.authenticated.my.022", "যুক্ত করুন")}</Button>
        </form>
      </section>

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{text("routes.authenticated.my.023", "নোটিফিকেশন ")}{unread.length > 0 && <span className="rounded-full bg-signal px-2 py-0.5 text-xs text-signal-foreground">{bnNum(unread.length)}</span>}</h2>
          {unread.length > 0 && <Button size="sm" variant="ghost" onClick={markAllRead}>{text("routes.authenticated.my.024", "সব পঠিত করুন")}</Button>}
        </div>
        <ul className="mt-2 divide-y rounded-xl border bg-card">
          {(notifications.data ?? []).map((n) => (
            <li key={n.id} className={`px-4 py-3 text-sm ${n.read_at ? "opacity-60" : ""}`}>
              <p className="font-medium">{n.title}</p>
              {n.body && <p className="text-muted-foreground">{n.body}</p>}
              <p className="text-xs text-muted-foreground">{bnDate(n.created_at)}</p>
            </li>
          ))}
          {!notifications.data?.length && <li className="px-4 py-6 text-center text-sm text-muted-foreground">{text("routes.authenticated.my.025", "আপনার কোনো নতুন নোটিফিকেশন নেই।")}</li>}
        </ul>
      </section>
    </Container>
  );
}
