import { useContent } from '@/lib/cms/ContentProvider';
import { createFileRoute } from "@tanstack/react-router";
import { FeatureGate } from "@/lib/controls";
import { useRef, useState } from "react";
import { Paperclip, Send, Star } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { Container, PageHeader } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { listEvidence, uploadEvidence } from "@/lib/evidence.functions";
import { bnDate, bnNum, statusLabel } from "@/lib/bn";

export const Route = createFileRoute("/track")({
  validateSearch: (s: Record<string, unknown>): { tn?: string } => (typeof s["tn"] === "string" ? { tn: s["tn"] } : {}),
  head: ({ matches }) => { const values = matches[0]?.loaderData as Record<string,string> | undefined; const copy = (key: string, fallback: string) => values?.[key] ?? fallback; return ({
    meta: [
      { title: copy("routes.track.001", "অভিযোগ ট্র্যাক করুন — আমাদের চরকেওয়ার") },
      { name: "description", content: copy("routes.track.002", "ট্র্যাকিং নম্বর ও গোপন পিন দিয়ে আপনার অভিযোগের অবস্থা দেখুন।") },
      { property: "og:title", content: copy("routes.track.003", "অভিযোগ ট্র্যাক করুন") },
      { property: "og:description", content: copy("routes.track.004", "ট্র্যাকিং নম্বর ও পিন দিয়ে অভিযোগের অগ্রগতি দেখুন।") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }); },
  component: () => { const copy = useContent(); return <FeatureGate flag="complaint_tracking" pageKey="track" title={copy("routes.track.005", "অভিযোগ ট্র্যাক")}><Track /></FeatureGate>; },
});

type Msg = { sender_type: string; body: string; created_at: string };
type Result = {
  tracking_no: string; title: string; status: string; status_note: string | null; created_at: string;
  is_published: boolean; category: string; village: string | null; ward: number | null; has_feedback: boolean;
  history: { status: string; note: string | null; created_at: string }[];
  messages: Msg[];
};



function Track() { const copy = useContent(); 
  const { tn = "" } = Route.useSearch();
  const [no, setNo] = useState(tn);
  const [pin, setPin] = useState("");
  const [res, setRes] = useState<Result | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function go(e?: React.FormEvent) {
    e?.preventDefault();
    setErr(""); setBusy(true);
    const { data, error } = await supabase.rpc("track_complaint", { _tracking_no: no, _pin: pin });
    setBusy(false);
    if (error || !data) { setErr("ট্র্যাকিং নম্বর বা পিন সঠিক নয়, অথবা বেশিক্ষণ ভুল পিন দেওয়ার জন্য অস্থায়ীভাবে লক হয়েছে।"); setRes(null); return; }
    setRes(data as unknown as Result);
  }

  return (
    <>
      <PageHeader title={copy("routes.track.011", "অভিযোগ ট্র্যাক করুন")} subtitle={copy("routes.track.012", "ট্র্যাকিং নম্বর ও জমার সময় দেওয়া গোপন পিন লিখুন।")} />
      <Container>
        <form onSubmit={go} className="mx-auto grid max-w-xl gap-4 rounded-2xl border bg-card p-6">
          <div className="space-y-1.5"><Label>{copy("routes.track.013", "ট্র্যাকিং নম্বর")}</Label><Input value={no} onChange={(e) => setNo(e.target.value)} placeholder={copy("routes.track.014", "CK-XXXXXX-XXXXXX")} className="font-mono" /></div>
          <div className="space-y-1.5"><Label>{copy("routes.track.015", "গোপন পিন")}</Label><Input value={pin} onChange={(e) => setPin(e.target.value)} type="password" inputMode="numeric" maxLength={8} /></div>
          {err && <p className="text-sm text-signal">{err}</p>}
          <Button type="submit" disabled={busy || !no || !pin}>{busy ? copy("routes.track.016", "খোঁজা হচ্ছে…") : copy("routes.track.017", "অবস্থা দেখুন")}</Button>
        </form>
        {res && <ComplaintView key={res.tracking_no} res={res} pin={pin} refresh={() => go()} />}
      </Container>
    </>
  );
}

function ComplaintView({ res, pin, refresh }: { res: Result; pin: string; refresh: () => void }) { const copy = useContent(); 
  return (
    <div className="mx-auto mt-6 max-w-xl space-y-6">
      <div className="rounded-2xl border bg-card p-6">
        <p className="font-mono text-sm text-muted-foreground">{res.tracking_no}</p>
        <h2 className="mt-1 text-xl font-bold">{res.title}</h2>
        <p className="mt-2 inline-block rounded-full bg-secondary px-3 py-1 text-sm font-medium text-secondary-foreground">{statusLabel[res.status] ?? res.status}</p>
        {res.status_note && <p className="mt-2 text-sm">{res.status_note}</p>}
        <p className="mt-2 text-xs text-muted-foreground">
          {res.category} · {res.village ?? "—"}{res.ward ? `${copy('routes.track.018',' · ওয়ার্ড ')}${bnNum(res.ward)}` : ""} {copy("routes.track.019", " · জমা: ")}{bnDate(res.created_at)}
        </p>
        <h3 className="mt-5 font-semibold">{copy("routes.track.020", "অগ্রগতি")}</h3>
        <ol className="mt-2 space-y-3 border-l-2 border-primary/30 pl-4">
          {res.history.map((h, i) => (
            <li key={i}>
              <p className="font-medium">{statusLabel[h.status] ?? h.status}</p>
              {h.note && <p className="text-sm text-muted-foreground">{h.note}</p>}
              <p className="text-xs text-muted-foreground">{bnDate(h.created_at)}</p>
            </li>
          ))}
        </ol>
      </div>
      <ChatBox res={res} pin={pin} refresh={refresh} />
      <EvidenceBox trackingNo={res.tracking_no} pin={pin} />
      {res.status === "resolved" && !res.has_feedback && <FeedbackBox trackingNo={res.tracking_no} pin={pin} refresh={refresh} />}
      {res.status === "resolved" && res.has_feedback && (
        <p className="rounded-xl border bg-card p-4 text-center text-sm text-muted-foreground">{copy("routes.track.021", "আপনার মতামতের জন্য ধন্যবাদ।")}</p>
      )}
    </div>
  );
}

function ChatBox({ res, pin, refresh }: { res: Result; pin: string; refresh: () => void }) { const copy = useContent();
 const senderBn: Record<string,string> = { citizen: copy("routes.track.006", "আপনি"), moderator: copy("routes.track.007", "মডারেটর"), reviewer: copy("routes.track.008", "পর্যালোচক"), super_admin: copy("routes.track.009", "প্রধান প্রশাসক") }; 
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function send() {
    if (!msg.trim()) return;
    setBusy(true);
    const { data, error } = await supabase.rpc("post_complaint_message", { _tracking_no: res.tracking_no, _pin: pin, _body: msg.trim() });
    setBusy(false);
    if (error || !data) { toast.error("বার্তা পাঠানো যায়নি।"); return; }
    setMsg(""); refresh();
  }
  return (
    <div className="rounded-2xl border bg-card p-6">
      <h3 className="font-semibold">{copy("routes.track.023", "প্রশাসনের সাথে যোগাযোগ")}</h3>
      <div className="mt-3 max-h-80 space-y-2 overflow-y-auto">
        {res.messages.length === 0 && <p className="text-sm text-muted-foreground">{copy("routes.track.024", "এখনো কোনো বার্তা নেই। প্রয়োজনে প্রশাসন এখানে আপনার সাথে যোগাযোগ করবে।")}</p>}
        {res.messages.map((m, i) => (
          <div key={i} className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${m.sender_type === "citizen" ? "ml-auto bg-primary text-primary-foreground" : "bg-muted"}`}>
            <p>{m.body}</p>
            <p className={`mt-1 text-[10px] ${m.sender_type === "citizen" ? "text-primary-foreground/70" : "text-muted-foreground"}`}>{senderBn[m.sender_type] ?? m.sender_type} · {bnDate(m.created_at)}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <Input value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={2000} placeholder={copy("routes.track.025", "বার্তা লিখুন…")} onKeyDown={(e) => e.key === "Enter" && send()} />
        <Button size="icon" onClick={send} disabled={busy || !msg.trim()} aria-label={copy("routes.track.026", "পাঠান")}><Send className="size-4" /></Button>
      </div>
    </div>
  );
}

function EvidenceBox({ trackingNo, pin }: { trackingNo: string; pin: string }) { const copy = useContent(); 
  const listFn = useServerFn(listEvidence);
  const uploadFn = useServerFn(uploadEvidence);
  const [files, setFiles] = useState<{ name: string; url: string }[] | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function load() {
    setBusy(true);
    try { setFiles(await listFn({ data: { trackingNo, pin } })); } catch { setFiles([]); }
    setBusy(false);
  }
  async function upload(file: File) {
    setBusy(true);
    try {
      const base64 = await new Promise<string>((res, rej) => {
        const r = new FileReader();
        r.onload = () => res((r.result as string).split(",")[1] ?? "");
        r.onerror = rej;
        r.readAsDataURL(file);
      });
      await uploadFn({ data: { trackingNo, pin, fileName: file.name, contentType: file.type, base64 } });
      toast.success(copy("routes.track.027", "ফাইল যোগ হয়েছে"));
      await load();
    } catch (e) { toast.error(e instanceof Error ? e.message : "আপলোড ব্যর্থ"); }
    setBusy(false);
  }
  return (
    <div className="rounded-2xl border bg-card p-6">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">{copy("routes.track.029", "সংযুক্ত প্রমাণ")}</h3>
        <div className="flex gap-2">
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden" onChange={(e) => { const fl = e.target.files?.[0]; if (fl) upload(fl); e.target.value = ""; }} />
          <Button size="sm" variant="outline" disabled={busy} onClick={() => fileRef.current?.click()}><Paperclip className="size-4" /> {copy("routes.track.030", " যোগ করুন")}</Button>
          {files === null && <Button size="sm" variant="ghost" disabled={busy} onClick={load}>{copy("routes.track.031", "দেখুন")}</Button>}
        </div>
      </div>
      {files !== null && (
        files.length === 0
          ? <p className="mt-2 text-sm text-muted-foreground">{copy("routes.track.032", "কোনো ফাইল সংযুক্ত নেই।")}</p>
          : <ul className="mt-2 space-y-1">{files.map((f) => <li key={f.name}><a href={f.url} target="_blank" rel="noreferrer" className="text-sm text-primary underline">{f.name.split("-").slice(1).join("-") || f.name}</a></li>)}</ul>
      )}
    </div>
  );
}

function FeedbackBox({ trackingNo, pin, refresh }: { trackingNo: string; pin: string; refresh: () => void }) { const copy = useContent(); 
  const [rating, setRating] = useState(0);
  const [comm, setComm] = useState(0);
  const [solved, setSolved] = useState<boolean | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!rating || solved === null) { toast.error("রেটিং ও সমাধানের উত্তর দিন।"); return; }
    setBusy(true);
    const { data, error } = await supabase.rpc("submit_feedback", {
      _tracking_no: trackingNo, _pin: pin, _rating: rating, _resolution_satisfied: solved,
      _communication_rating: (comm || null) as number, _feedback: text.trim(),
    });
    setBusy(false);
    if (error || !data) { toast.error("মতামত জমা হয়নি।"); return; }
    toast.success(copy("routes.track.035", "আপনার মতামতের জন্য ধন্যবাদ!"));
    refresh();
  }

  const stars = (v: number, setV: (n: number) => void) => (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" onClick={() => setV(n)} aria-label={`${n}${copy('routes.track.036',' তারকা')}`}>
          <Star className={`size-6 ${n <= v ? "fill-amber-400 text-amber-400" : "text-muted-foreground"}`} />
        </button>
      ))}
    </div>
  );

  return (
    <div className="rounded-2xl border bg-card p-6">
      <h3 className="font-semibold">{copy("routes.track.037", "আপনার মতামত দিন")}</h3>
      <div className="mt-3 space-y-3">
        <div><p className="text-sm">{copy("routes.track.038", "আপনার অভিযোগের সমাধানে আপনি কতটা সন্তুষ্ট?")}</p>{stars(rating, setRating)}</div>
        <div><p className="text-sm">{copy("routes.track.039", "প্রশাসনের যোগাযোগ কেমন ছিল?")}</p>{stars(comm, setComm)}</div>
        <div>
          <p className="text-sm">{copy("routes.track.040", "সমস্যাটি বাস্তবে সমাধান হয়েছে কি?")}</p>
          <div className="mt-1 flex gap-2">
            <Button size="sm" variant={solved === true ? "default" : "outline"} onClick={() => setSolved(true)}>{copy("routes.track.041", "হ্যাঁ")}</Button>
            <Button size="sm" variant={solved === false ? "default" : "outline"} onClick={() => setSolved(false)}>{copy("routes.track.042", "না")}</Button>
          </div>
        </div>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder={copy("routes.track.043", "অতিরিক্ত মতামত (ঐচ্ছিক)")} />
        <Button onClick={submit} disabled={busy}>{busy ? copy("routes.track.044", "জমা হচ্ছে…") : copy("routes.track.045", "মতামত জমা দিন")}</Button>
      </div>
    </div>
  );
}
