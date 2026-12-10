import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { permanentlyDeleteComplaint } from "@/lib/complaints.functions";
import { listEvidenceStaff } from "@/lib/evidence.functions";
import { bnDate, bnNum, statusLabel } from "@/lib/bn";
import { ErrorState, Loading } from "@/components/site/States";

const selectCls = "h-9 rounded-md border bg-background px-2 text-sm";
const senderBn: Record<string, string> = { citizen: "নাগরিক", moderator: "মডারেটর", reviewer: "পর্যালোচক", super_admin: "প্রধান প্রশাসক" };
const reviewBn: Record<string, string> = { approve: "অনুমোদনের সুপারিশ", reject: "প্রত্যাখ্যানের সুপারিশ", request_info: "অতিরিক্ত তথ্য চাওয়া" };

export function ComplaintsAdmin({ isSuper, myId }: { isSuper: boolean; myId: string }) {
  const [filter, setFilter] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<any>(null);
  const [mine, setMine] = useState(false);
  const { data, refetch, isLoading, isError } = useQuery({
    queryKey: ["admin-complaints"],
    queryFn: async () => (await supabase.from("complaints").select("*, villages(name_bn), complaint_private(is_anonymous, name, phone, email)").is("deleted_at", null).order("created_at", { ascending: false })).data ?? [],
  });

  if (open) return <ComplaintDetail c={open} isSuper={isSuper} myId={myId} onBack={() => { setOpen(null); refetch(); }} />;

  if (isLoading) return <Loading rows={4} />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;
  const list = (data ?? []).filter((c) =>
    (!filter || c.status === filter) && (!mine || c.assigned_to === myId) &&
    (!q || c.title.includes(q) || c.tracking_no.toLowerCase().includes(q.toLowerCase())),
  );
  const counts = (data ?? []).reduce<Record<string, number>>((a, c) => { a[c.status] = (a[c.status] ?? 0) + 1; return a; }, {});

  return (
    <div className="space-y-3 py-4">
      <div className="flex flex-wrap gap-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="শিরোনাম বা ট্র্যাকিং নম্বর…" className="max-w-xs" />
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className={selectCls}>
          <option value="">সব অবস্থা ({bnNum(data?.length ?? 0)})</option>
          {Object.entries(statusLabel).map(([k, v]) => <option key={k} value={k}>{v} ({bnNum(counts[k] ?? 0)})</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} /> আমাকে বরাদ্দকৃত</label>
      </div>
      <ul className="divide-y rounded-xl border bg-card">
        {list.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div>
              <p className="font-medium">{c.title}</p>
              <p className="text-xs text-muted-foreground">
                <span className="font-mono">{c.tracking_no}</span> · {c.villages?.name_bn} · {c.category} · {bnDate(c.created_at)}
                {c.archived_at && " · আর্কাইভ"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium">{statusLabel[c.status] ?? c.status}</span>
              <Button size="sm" variant="outline" onClick={() => setOpen(c)}>খুলুন</Button>
            </div>
          </li>
        ))}
        {!list.length && <li className="px-4 py-6 text-center text-sm text-muted-foreground">এই বিভাগে বর্তমানে কোনো অভিযোগ নেই।</li>}
      </ul>
    </div>
  );
}

function ComplaintDetail({ c, isSuper, myId, onBack }: { c: any; isSuper: boolean; myId: string; onBack: () => void }) {
  const qc = useQueryClient();
  const deleteFn = useServerFn(permanentlyDeleteComplaint);
  const evidenceFn = useServerFn(listEvidenceStaff);
  const p = Array.isArray(c.complaint_private) ? c.complaint_private[0] : c.complaint_private;

  const messages = useQuery({
    queryKey: ["admin-msgs", c.id],
    refetchInterval: 15_000,
    refetchIntervalInBackground: false,
    queryFn: async () => (await supabase.from("complaint_messages").select("*").eq("complaint_id", c.id).order("created_at")).data ?? [],
  });
  const notes = useQuery({
    queryKey: ["admin-notes", c.id],
    queryFn: async () => (await supabase.from("complaint_notes").select("*").eq("complaint_id", c.id).order("created_at")).data ?? [],
  });
  const reviews = useQuery({
    queryKey: ["admin-reviews", c.id],
    queryFn: async () => (await supabase.from("complaint_reviews").select("*").eq("complaint_id", c.id).order("created_at", { ascending: false })).data ?? [],
  });
  const staff = useQuery({
    queryKey: ["admin-staff"],
    enabled: isSuper,
    queryFn: async () => {
      const { data: roles } = await supabase.from("user_roles").select("user_id, role").in("role", ["moderator", "complaint_reviewer", "editor", "content_editor"] as any);
      const ids = [...new Set((roles ?? []).map((r) => r.user_id))];
      if (!ids.length) return [];
      const { data: profs } = await supabase.from("profiles").select("id, email").in("id", ids);
      return profs ?? [];
    },
  });

  const [status, setStatus] = useState(c.status);
  const [note, setNote] = useState(c.status_note ?? "");
  const [msg, setMsg] = useState("");
  const [internal, setInternal] = useState("");
  const [review, setReview] = useState<{ rec: string; note: string }>({ rec: "approve", note: "" });
  const [delReason, setDelReason] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const [evidence, setEvidence] = useState<{ name: string; url: string }[] | null>(null);

  async function update(extra: Record<string, unknown> = {}) {
    const { error } = await supabase.from("complaints").update({ status, status_note: note || null, ...extra }).eq("id", c.id);
    if (error) { toast.error(error.message.includes("super admin") ? "চূড়ান্ত সিদ্ধান্ত শুধু প্রধান প্রশাসকের।" : "সংরক্ষণ হয়নি।"); return; }
    toast.success("সংরক্ষিত হয়েছে"); qc.invalidateQueries({ queryKey: ["admin-complaints"] });
  }
  async function sendMsg() {
    const { error } = await supabase.rpc("post_staff_message", { _complaint_id: c.id, _body: msg.trim() });
    if (error) { toast.error("বার্তা পাঠানো যায়নি।"); return; }
    setMsg(""); messages.refetch();
  }
  async function addNote() {
    const { error } = await supabase.from("complaint_notes").insert({ complaint_id: c.id, author_id: myId, body: internal.trim() });
    if (error) { toast.error("নোট সংরক্ষণ হয়নি।"); return; }
    setInternal(""); notes.refetch();
  }
  async function sendReview() {
    const { error } = await supabase.from("complaint_reviews").insert({ complaint_id: c.id, reviewer_id: myId, recommendation: review.rec as any, note: review.note || null });
    if (error) { toast.error("সুপারিশ জমা হয়নি।"); return; }
    toast.success("সুপারিশ প্রধান প্রশাসকের কাছে পাঠানো হয়েছে"); setReview({ rec: "approve", note: "" }); reviews.refetch();
  }
  async function assign(userId: string) {
    const { error } = await supabase.from("complaints").update({ assigned_to: userId || null }).eq("id", c.id);
    if (error) { toast.error("বরাদ্দ হয়নি।"); return; }
    toast.success("বরাদ্দ হালনাগাদ হয়েছে");
  }

  return (
    <div className="space-y-5 py-4">
      <Button variant="ghost" size="sm" onClick={onBack}>← তালিকায় ফিরুন</Button>

      <div className="rounded-xl border bg-card p-4">
        <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
          <span className="font-mono">{c.tracking_no}</span>
          <span>{c.villages?.name_bn} · {c.category} · {bnDate(c.created_at)}</span>
        </div>
        <p className="mt-1 text-lg font-semibold">{c.title}</p>
        <p className="mt-1 whitespace-pre-line text-sm">{c.description}</p>
        {c.location && <p className="mt-1 text-sm text-muted-foreground">স্থান: {c.location}</p>}
        <p className="mt-2 text-xs text-muted-foreground">
          অভিযোগকারী: {p?.is_anonymous ? "বেনামী" : `${p?.name ?? ""} ${p?.phone ?? ""} ${p?.email ?? ""}`} · প্রকাশে সম্মতি: {c.wants_public ? "হ্যাঁ" : "না"} · প্রকাশিত: {c.is_published ? "হ্যাঁ" : "না"}
        </p>
        <div className="mt-3">
          {evidence === null
            ? <Button size="sm" variant="ghost" onClick={async () => setEvidence(await evidenceFn({ data: { complaintId: c.id } }))}>সংযুক্ত প্রমাণ দেখুন</Button>
            : evidence.length === 0
              ? <p className="text-xs text-muted-foreground">কোনো সংযুক্ত ফাইল নেই।</p>
              : <ul className="space-y-3">{evidence.map((f) => <EvidenceReviewRow key={f.name} complaintId={c.id} file={f} myId={myId} />)}</ul>}
        </div>
      </div>

      {/* Status & decision */}
      <div className="rounded-xl border bg-card p-4">
        <h3 className="font-semibold">অবস্থা ও সিদ্ধান্ত</h3>
        <div className="mt-2 grid gap-2 sm:grid-cols-[200px_1fr_auto]">
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={selectCls}>
            {Object.entries(statusLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="নাগরিক-দৃশ্যমান নোট / ব্যাখ্যা" />
          <Button size="sm" onClick={() => update()}>সংরক্ষণ</Button>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">"সমাধান" ও "প্রত্যাখ্যান" চূড়ান্ত সিদ্ধান্ত — শুধু প্রধান প্রশাসক দিতে পারেন।</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {c.wants_public && isSuper && (
            <Button size="sm" variant="outline" onClick={() => update({ is_published: !c.is_published })}>{c.is_published ? "প্রকাশ বাতিল" : "প্রকাশ করুন"}</Button>
          )}
          {isSuper && !c.archived_at && <Button size="sm" variant="outline" onClick={() => update({ archived_at: new Date().toISOString(), status: "archived" })}>আর্কাইভ</Button>}
          {isSuper && c.archived_at && <Button size="sm" variant="outline" onClick={() => update({ archived_at: null, status: "under_review" })}>পুনরুদ্ধার</Button>}
        </div>
      </div>

      {/* Assignment */}
      {isSuper && (
        <div className="rounded-xl border bg-card p-4">
          <h3 className="font-semibold">বরাদ্দ</h3>
          <select defaultValue={c.assigned_to ?? ""} onChange={(e) => assign(e.target.value)} className={`${selectCls} mt-2`}>
            <option value="">অবরাদ্ধ</option>
            {(staff.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.email}</option>)}
          </select>
        </div>
      )}

      {/* Chat */}
      <div className="rounded-xl border bg-card p-4">
        <h3 className="font-semibold">নাগরিকের সাথে বার্তা</h3>
        <div className="mt-2 max-h-72 space-y-2 overflow-y-auto">
          {!messages.data?.length && <p className="text-sm text-muted-foreground">কোনো বার্তা নেই।</p>}
          {messages.data?.map((m) => (
            <div key={m.id} className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${m.sender_type === "citizen" ? "bg-muted" : "ml-auto bg-primary text-primary-foreground"}`}>
              <p>{m.body}</p>
              <p className={`mt-1 text-[10px] ${m.sender_type === "citizen" ? "text-muted-foreground" : "text-primary-foreground/70"}`}>{senderBn[m.sender_type]} · {bnDate(m.created_at)}</p>
            </div>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          <Input value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={2000} placeholder="নাগরিককে বার্তা লিখুন…" />
          <Button size="sm" onClick={sendMsg} disabled={!msg.trim()}>পাঠান</Button>
        </div>
      </div>

      {/* Internal notes */}
      <div className="rounded-xl border bg-card p-4">
        <h3 className="font-semibold">অভ্যন্তরীণ নোট <span className="text-xs font-normal text-muted-foreground">(নাগরিক দেখতে পান না)</span></h3>
        <ul className="mt-2 space-y-1 text-sm">
          {notes.data?.map((n) => <li key={n.id} className="rounded-lg bg-muted px-3 py-2">{n.body} <span className="text-xs text-muted-foreground">· {bnDate(n.created_at)}</span></li>)}
          {!notes.data?.length && <li className="text-muted-foreground">কোনো নোট নেই।</li>}
        </ul>
        <div className="mt-2 flex gap-2">
          <Input value={internal} onChange={(e) => setInternal(e.target.value)} maxLength={1000} placeholder="অভ্যন্তরীণ নোট…" />
          <Button size="sm" variant="outline" onClick={addNote} disabled={!internal.trim()}>যোগ করুন</Button>
        </div>
      </div>

      {/* Reviews */}
      <div className="rounded-xl border bg-card p-4">
        <h3 className="font-semibold">পর্যালোচনা সুপারিশ</h3>
        <ul className="mt-2 space-y-1 text-sm">
          {reviews.data?.map((r) => <li key={r.id} className="rounded-lg bg-muted px-3 py-2">{reviewBn[r.recommendation]} {r.note && `— ${r.note}`} <span className="text-xs text-muted-foreground">· {bnDate(r.created_at)}</span></li>)}
          {!reviews.data?.length && <li className="text-muted-foreground">কোনো সুপারিশ নেই।</li>}
        </ul>
        {!isSuper && (
          <div className="mt-2 grid gap-2 sm:grid-cols-[220px_1fr_auto]">
            <select value={review.rec} onChange={(e) => setReview({ ...review, rec: e.target.value })} className={selectCls}>
              {Object.entries(reviewBn).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <Input value={review.note} onChange={(e) => setReview({ ...review, note: e.target.value })} placeholder="মন্তব্য (ঐচ্ছিক)" />
            <Button size="sm" variant="outline" onClick={sendReview}>সুপারিশ পাঠান</Button>
          </div>
        )}
        <p className="mt-1 text-xs text-muted-foreground">সুপারিশ কখনো চূড়ান্ত সিদ্ধান্ত নয়।</p>
      </div>

      {/* Danger zone */}
      {isSuper && (
        <div className="rounded-xl border border-destructive/40 bg-card p-4">
          <h3 className="font-semibold text-destructive">স্থায়ী মুছে ফেলা</h3>
          {!confirmDel ? (
            <Button size="sm" variant="destructive" className="mt-2" onClick={() => setConfirmDel(true)}>স্থায়ীভাবে মুছুন…</Button>
          ) : (
            <div className="mt-2 space-y-2">
              <p className="text-sm text-signal">সতর্কতা: অভিযোগ, ব্যক্তিগত তথ্য, বার্তা, নোট ও সংযুক্ত ফাইল স্থায়ীভাবে মুছে যাবে। এটি ফেরানো যাবে না।</p>
              <Textarea value={delReason} onChange={(e) => setDelReason(e.target.value)} placeholder="মুছে ফেলার কারণ (অন্তত ১০ অক্ষর, বাধ্যতামূলক)" />
              <div className="flex gap-2">
                <Button size="sm" variant="destructive" disabled={delReason.trim().length < 10} onClick={async () => {
                  try {
                    await deleteFn({ data: { complaintId: c.id, reason: delReason.trim() } });
                    toast.success("স্থায়ীভাবে মুছে ফেলা হয়েছে"); onBack();
                  } catch (e) { toast.error(e instanceof Error ? e.message : "মুছে ফেলা যায়নি।"); }
                }}>নিশ্চিত করুন — স্থায়ীভাবে মুছুন</Button>
                <Button size="sm" variant="outline" onClick={() => setConfirmDel(false)}>বাতিল</Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const evidenceDecisionLabel: Record<string, string> = { accepted: "গ্রহণযোগ্য", rejected: "অগ্রহণযোগ্য", needs_more: "আরও তথ্য দরকার" };

function EvidenceReviewRow({ complaintId, file, myId }: { complaintId: string; file: { name: string; url: string }; myId: string }) {
  const history = useQuery({
    queryKey: ["evidence-reviews", complaintId, file.name],
    queryFn: async () => (await supabase.from("evidence_reviews").select("id, decision, note, created_at").eq("complaint_id", complaintId).eq("file_name", file.name).order("created_at", { ascending: false })).data ?? [],
  });
  const [decision, setDecision] = useState("accepted");
  const [note, setNote] = useState("");
  async function save() {
    const { error } = await supabase.from("evidence_reviews").insert({ complaint_id: complaintId, file_name: file.name, reviewer_id: myId, decision, note: note.trim() || null });
    if (error) { toast.error("পর্যালোচনা সংরক্ষণ হয়নি।"); return; }
    toast.success("প্রমাণ পর্যালোচনা সংরক্ষিত"); setNote(""); history.refetch();
  }
  const latest = history.data?.[0];
  return (
    <li className="rounded-lg border p-3">
      <a href={file.url} target="_blank" rel="noreferrer" className="break-all text-sm text-primary underline">{file.name}</a>
      <p className="mt-1 text-xs text-muted-foreground">সর্বশেষ পর্যালোচনা: {latest ? `${evidenceDecisionLabel[latest.decision]} · ${bnDate(latest.created_at)}${latest.note ? ` · ${latest.note}` : ""}` : "এখনও হয়নি"}</p>
      <div className="mt-2 grid gap-2 sm:grid-cols-[180px_1fr_auto]">
        <select aria-label="প্রমাণের সিদ্ধান্ত" value={decision} onChange={(e) => setDecision(e.target.value)} className={selectCls}>
          {Object.entries(evidenceDecisionLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="অভ্যন্তরীণ নোট (নাগরিক দেখবেন না)" />
        <Button size="sm" variant="outline" onClick={save}>সংরক্ষণ</Button>
      </div>
    </li>
  );
}
