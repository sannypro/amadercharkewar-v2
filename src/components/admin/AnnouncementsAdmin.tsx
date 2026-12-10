import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Loading, ErrorState } from "@/components/site/States";
import { bnDate } from "@/lib/bn";
import { MSG } from "@/lib/ui-messages";

const typeLabel: Record<string, string> = { info: "তথ্য", notice: "নোটিশ", warning: "সতর্কতা", emergency: "জরুরি", maintenance: "রক্ষণাবেক্ষণ" };
const freqLabel: Record<string, string> = { once_visitor: "প্রতি দর্শকে একবার", once_session: "প্রতি সেশনে একবার", every_visit: "প্রতিবার", interval: "নির্দিষ্ট ব্যবধানে" };
const statusLabel: Record<string, string> = { draft: "খসড়া", published: "প্রকাশিত", archived: "আর্কাইভ" };

const empty = { title_bn: "", title_en: "", body: "", type: "info", image_url: "", cta_label: "", cta_link: "", status: "draft", start_at: "", end_at: "", frequency: "once_visitor", interval_hours: "", priority: "0" };

export function AnnouncementsAdmin() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-announcements"],
    queryFn: async () => (await supabase.from("announcements").select("*").order("created_at", { ascending: false })).data ?? [],
  });
  const [edit, setEdit] = useState<any>(null);

  if (isLoading) return <Loading />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;
  if (edit) return <Editor a={edit} onDone={() => { setEdit(null); refetch(); }} />;

  return (
    <div className="space-y-3 py-4">
      <Button size="sm" onClick={() => setEdit({ ...empty })}>নতুন ঘোষণা</Button>
      <ul className="divide-y rounded-xl border bg-card">
        {(data ?? []).map((a) => (
          <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate font-medium">{a.title_bn}</p>
              <p className="truncate text-xs text-muted-foreground">
                {typeLabel[a.type]} · {statusLabel[a.status]} · {freqLabel[a.frequency]} · {bnDate(a.updated_at)}
              </p>
            </div>
            <Button size="sm" variant="outline" className="shrink-0" onClick={() => setEdit({
              ...a,
              start_at: a.start_at?.slice(0, 16) ?? "", end_at: a.end_at?.slice(0, 16) ?? "",
              interval_hours: a.interval_hours?.toString() ?? "", priority: a.priority?.toString() ?? "0",
            })}>সম্পাদনা</Button>
          </li>
        ))}
        {!data?.length && <li className="px-4 py-6 text-center text-sm text-muted-foreground">এখনো কোনো ঘোষণা নেই।</li>}
      </ul>
    </div>
  );
}

function Editor({ a, onDone }: { a: any; onDone: () => void }) {
  const [f, setF] = useState<any>(a);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);

  async function save(status?: string) {
    if (f.title_bn.trim().length < 2) { toast.error("শিরোনাম দিন।"); return; }
    setBusy(true);
    const { error } = await supabase.rpc("save_announcement", {
      _id: f.id ?? null, _title_bn: f.title_bn.trim(),
      _type: f.type,
      _status: status ?? f.status, _frequency: f.frequency,
      _priority: Number(f.priority) || 0,
      ...(f.title_en ? { _title_en: f.title_en } : {}),
      ...(f.body ? { _body: f.body } : {}),
      ...(f.image_url ? { _image_url: f.image_url } : {}),
      ...(f.cta_label ? { _cta_label: f.cta_label } : {}),
      ...(f.cta_link ? { _cta_link: f.cta_link } : {}),
      ...(f.start_at ? { _start_at: new Date(f.start_at).toISOString() } : {}),
      ...(f.end_at ? { _end_at: new Date(f.end_at).toISOString() } : {}),
      ...(f.interval_hours ? { _interval_hours: Number(f.interval_hours) } : {}),
    });
    setBusy(false);
    if (error) { toast.error(error.message.includes("super admin") ? MSG.permissionDenied : MSG.saveFailed); return; }
    toast.success(status === "published" ? MSG.published : MSG.saved); onDone();
  }

  if (preview)
    return (
      <div className="space-y-4 py-4">
        <Button size="sm" variant="outline" onClick={() => setPreview(false)}>সম্পাদনায় ফিরুন</Button>
        <div className="mx-auto max-w-md rounded-xl border bg-card p-6 shadow-lg">
          <p className="font-display text-lg font-bold">{f.title_bn || "শিরোনাম"}</p>
          {f.title_en && <p className="text-sm text-muted-foreground">{f.title_en}</p>}
          {f.image_url && <img src={f.image_url} alt="" className="mt-3 w-full rounded-lg" />}
          {f.body && <p className="mt-3 whitespace-pre-wrap text-sm">{f.body}</p>}
          <div className="mt-4 flex justify-end gap-2">
            {f.cta_label && <Button size="sm">{f.cta_label}</Button>}
            <Button size="sm" variant="outline">বন্ধ করুন</Button>
          </div>
        </div>
      </div>
    );

  return (
    <div className="max-w-2xl space-y-3 py-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Input value={f.title_bn} placeholder="শিরোনাম (বাংলা)" onChange={(e) => setF({ ...f, title_bn: e.target.value })} />
        <Input value={f.title_en ?? ""} placeholder="শিরোনাম (ইংরেজি, ঐচ্ছিক)" onChange={(e) => setF({ ...f, title_en: e.target.value })} />
      </div>
      <Textarea value={f.body ?? ""} rows={4} placeholder="বিস্তারিত বার্তা" onChange={(e) => setF({ ...f, body: e.target.value })} />
      <Input value={f.image_url ?? ""} placeholder="ছবির URL (ঐচ্ছিক)" onChange={(e) => setF({ ...f, image_url: e.target.value })} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Input value={f.cta_label ?? ""} placeholder="বাটনের লেখা (ঐচ্ছিক)" onChange={(e) => setF({ ...f, cta_label: e.target.value })} />
        <Input value={f.cta_link ?? ""} placeholder="বাটনের লিংক" onChange={(e) => setF({ ...f, cta_link: e.target.value })} />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })} className="h-9 rounded-md border bg-background px-2 text-sm" aria-label="ধরন">
          {Object.entries(typeLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select value={f.frequency} onChange={(e) => setF({ ...f, frequency: e.target.value })} className="h-9 rounded-md border bg-background px-2 text-sm" aria-label="কতবার দেখাবে">
          {Object.entries(freqLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <Input value={f.priority} type="number" placeholder="অগ্রাধিকার" onChange={(e) => setF({ ...f, priority: e.target.value })} aria-label="অগ্রাধিকার" />
      </div>
      {f.frequency === "interval" && (
        <Input value={f.interval_hours} type="number" placeholder="কত ঘণ্টা পরপর দেখাবে" onChange={(e) => setF({ ...f, interval_hours: e.target.value })} />
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1"><p className="text-sm font-medium">শুরু (ঐচ্ছিক)</p><Input type="datetime-local" value={f.start_at} onChange={(e) => setF({ ...f, start_at: e.target.value })} /></div>
        <div className="space-y-1"><p className="text-sm font-medium">শেষ (ঐচ্ছিক)</p><Input type="datetime-local" value={f.end_at} onChange={(e) => setF({ ...f, end_at: e.target.value })} /></div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={busy} onClick={() => save("draft")}>খসড়া সংরক্ষণ</Button>
        <Button size="sm" disabled={busy} onClick={() => save("published")}>প্রকাশ করুন</Button>
        {f.status === "published" && <Button size="sm" variant="outline" disabled={busy} onClick={() => save("archived")}>আর্কাইভ</Button>}
        {f.status === "archived" && <Button size="sm" variant="outline" disabled={busy} onClick={() => save("draft")}>পুনরুদ্ধার</Button>}
        <Button size="sm" variant="ghost" onClick={() => setPreview(true)}>প্রিভিউ</Button>
        <Button size="sm" variant="ghost" onClick={onDone}>বাতিল</Button>
      </div>
    </div>
  );
}
