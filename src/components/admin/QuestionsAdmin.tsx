import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { bnDate, questionStatusLabel } from "@/lib/bn";

const selectCls = "h-9 rounded-md border bg-background px-2 text-sm";

export function QuestionsAdmin({ isSuper, myId }: { isSuper: boolean; myId: string }) {
  const [filter, setFilter] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<any>(null);
  const { data, refetch } = useQuery({
    queryKey: ["admin-questions"],
    queryFn: async () => (await supabase.from("questions").select("*, answers(id, body, is_published, created_at)").order("created_at", { ascending: false })).data ?? [],
  });

  if (open) return <QuestionDetail q={open} isSuper={isSuper} myId={myId} onBack={() => { setOpen(null); refetch(); }} />;

  const list = (data ?? []).filter((x) => (!filter || x.status === filter) && (!q || x.question.includes(q)));
  return (
    <div className="space-y-3 py-4">
      <div className="flex flex-wrap gap-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="প্রশ্ন খুঁজুন…" className="max-w-xs" />
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className={selectCls}>
          <option value="">সব অবস্থা</option>
          {Object.entries(questionStatusLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <ul className="divide-y rounded-xl border bg-card">
        {list.map((x) => {
          const ans = Array.isArray(x.answers) ? x.answers[0] : x.answers;
          return (
            <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <div>
                <p className="font-medium">{x.question}</p>
                <p className="text-xs text-muted-foreground">
                  {x.asker_name ?? "বেনামী"} · {bnDate(x.created_at)} · {ans ? (ans.is_published ? "উত্তর প্রকাশিত" : "খসড়া উত্তর আছে") : "উত্তর নেই"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium">{questionStatusLabel[x.status] ?? x.status}</span>
                <Button size="sm" variant="outline" onClick={() => setOpen(x)}>খুলুন</Button>
              </div>
            </li>
          );
        })}
        {!list.length && <li className="px-4 py-6 text-center text-sm text-muted-foreground">এখনো কোনো প্রশ্ন পাওয়া যায়নি।</li>}
      </ul>
    </div>
  );
}

function QuestionDetail({ q, isSuper, myId, onBack }: { q: any; isSuper: boolean; myId: string; onBack: () => void }) {
  const existing = Array.isArray(q.answers) ? q.answers[0] : q.answers;
  const [body, setBody] = useState(existing?.body ?? "");
  const [status, setStatus] = useState(q.status);

  async function saveStatus(extra: Record<string, unknown> = {}) {
    const { error } = await supabase.from("questions").update({ status, reviewed_by: myId, ...extra }).eq("id", q.id);
    if (error) { toast.error(error.message.includes("super admin") ? "প্রকাশ শুধু প্রধান প্রশাসক করতে পারেন।" : "সংরক্ষণ হয়নি।"); return; }
    toast.success("সংরক্ষিত হয়েছে");
  }

  async function saveAnswer(publish: boolean) {
    if (!body.trim()) { toast.error("উত্তর লিখুন।"); return; }
    if (existing) {
      const { error } = await supabase.from("answers").update({ body: body.trim(), ...(publish ? { is_published: true } : {}) }).eq("id", existing.id);
      if (error) { toast.error(error.message.includes("super admin") ? "প্রকাশ শুধু প্রধান প্রশাসক করতে পারেন।" : "সংরক্ষণ হয়নি।"); return; }
    } else {
      const { error } = await supabase.from("answers").insert({ question_id: q.id, author_id: myId, body: body.trim(), is_published: publish });
      if (error) { toast.error(error.message.includes("super admin") ? "প্রকাশ শুধু প্রধান প্রশাসক করতে পারেন।" : "সংরক্ষণ হয়নি।"); return; }
    }
    if (publish) {
      await supabase.from("questions").update({ is_published: true, status: "published" }).eq("id", q.id);
      toast.success("উত্তর প্রকাশিত হয়েছে");
    } else {
      await supabase.from("questions").update({ status: isSuper ? "answered" : "draft_answer" }).eq("id", q.id);
      toast.success("উত্তর সংরক্ষিত হয়েছে");
    }
    onBack();
  }

  async function unpublish() {
    const { error } = await supabase.from("questions").update({ is_published: false, status: "answered" }).eq("id", q.id);
    if (error) { toast.error("প্রকাশ বাতিল শুধু প্রধান প্রশাসক করতে পারেন।"); return; }
    if (existing) await supabase.from("answers").update({ is_published: false }).eq("id", existing.id);
    toast.success("প্রকাশ বাতিল হয়েছে"); onBack();
  }

  return (
    <div className="max-w-2xl space-y-4 py-4">
      <Button variant="ghost" size="sm" onClick={onBack}>← তালিকায় ফিরুন</Button>
      <div className="rounded-xl border bg-card p-4">
        <p className="font-medium">{q.question}</p>
        <p className="mt-1 text-xs text-muted-foreground">{q.asker_name ?? "বেনামী"} · {bnDate(q.created_at)}</p>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm">অবস্থা:</span>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={selectCls}>
          {Object.entries(questionStatusLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <Button size="sm" variant="outline" onClick={() => saveStatus()}>সংরক্ষণ</Button>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">উত্তর</p>
        <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={5} placeholder="উত্তর লিখুন…" />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => saveAnswer(false)}>খসড়া সংরক্ষণ</Button>
          {isSuper && <Button size="sm" onClick={() => saveAnswer(true)}>প্রকাশ করুন</Button>}
          {isSuper && q.is_published && <Button size="sm" variant="outline" onClick={unpublish}>প্রকাশ বাতিল</Button>}
        </div>
        {!isSuper && <p className="text-xs text-muted-foreground">আপনি খসড়া উত্তর লিখতে পারেন; চূড়ান্ত প্রকাশ প্রধান প্রশাসক করেন।</p>}
      </div>
      {isSuper && <DangerZone q={q} onDone={onBack} />}
    </div>
  );
}

function DangerZone({ q, onDone }: { q: any; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [busy, setBusy] = useState(false);

  async function archive() {
    const { error } = await supabase.from("questions").update({ status: "archived", is_published: false }).eq("id", q.id);
    if (error) { toast.error("আর্কাইভ হয়নি।"); return; }
    toast.success("আর্কাইভ হয়েছে"); onDone();
  }

  async function permanentDelete() {
    setBusy(true);
    const { error } = await supabase.rpc("delete_question_permanent", { _question_id: q.id, _reason: reason.trim(), _confirm_text: confirmText });
    setBusy(false);
    if (error) {
      toast.error(error.message.includes("confirmation") ? "নিশ্চিতকরণের লেখা মেলেনি।" : error.message.includes("reason") ? "কারণ অন্তত ১০ অক্ষরের হতে হবে।" : "মুছে ফেলা যায়নি।");
      return;
    }
    toast.success("স্থায়ীভাবে মুছে ফেলা হয়েছে"); onDone();
  }

  return (
    <div className="space-y-3 rounded-xl border border-destructive/30 p-4">
      <p className="text-sm font-semibold text-destructive">বিপদ অঞ্চল</p>
      <p className="text-xs text-muted-foreground">সাধারণত আর্কাইভই যথেষ্ট। স্থায়ী মুছে ফেলা আর ফেরানো যায় না।</p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={archive}>আর্কাইভ</Button>
        <Button size="sm" variant="destructive" onClick={() => setOpen(!open)}>স্থায়ীভাবে মুছুন</Button>
      </div>
      {open && (
        <div className="space-y-2 rounded-lg border bg-card p-3">
          <Textarea value={reason} rows={2} placeholder="মুছে ফেলার কারণ (অন্তত ১০ অক্ষর)" onChange={(e) => setReason(e.target.value)} />
          <p className="text-xs text-muted-foreground">নিশ্চিত করতে প্রশ্নটি হুবহু লিখুন:</p>
          <Input value={confirmText} placeholder={q.question} onChange={(e) => setConfirmText(e.target.value)} />
          <Button size="sm" variant="destructive" disabled={busy || reason.trim().length < 10 || confirmText !== q.question} onClick={permanentDelete}>
            চূড়ান্তভাবে মুছে ফেলুন
          </Button>
        </div>
      )}
    </div>
  );
}
