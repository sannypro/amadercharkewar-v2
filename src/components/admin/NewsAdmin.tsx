import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { bnDate } from "@/lib/bn";
import { MediaPicker } from './MediaPicker';
import { NewsWorkspace } from './NewsWorkspace';

type Kind = "news" | "notices";
const kindBn: Record<Kind, string> = { news: "সংবাদ", notices: "নোটিশ" };

export function NewsAdmin() {
  const [kind, setKind] = useState<Kind>("notices");
  const [q, setQ] = useState("");
  const { data, refetch } = useQuery({
    queryKey: ["admin-content", kind],
    queryFn: async () => (await supabase.from(kind).select("*").order("created_at", { ascending: false })).data ?? [],
  });
  const [edit, setEdit] = useState<any>(null);

  if (edit) return <ContentEditor kind={kind} item={edit} onDone={() => { setEdit(null); refetch(); }} />;

  if (kind === 'news') return <><Button variant="outline" onClick={() => setKind('notices')}>নোটিশ ব্যবস্থাপনা</Button><NewsWorkspace /></>;

  const list = (data ?? []).filter((x) => !q || x.title.includes(q));
  return (
    <div className="space-y-3 py-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-lg border">
          {(Object.keys(kindBn) as Kind[]).map((k) => (
            <button key={k} onClick={() => { setKind(k); setEdit(null); }} className={`px-3 py-1.5 text-sm ${kind === k ? "bg-primary text-primary-foreground" : ""} first:rounded-l-lg last:rounded-r-lg`}>{kindBn[k]}</button>
          ))}
        </div>
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="খুঁজুন…" className="max-w-xs" />
        <Button size="sm" className="ml-auto" onClick={() => setEdit({ title: "", body: "", source_url: "", is_published: false, is_featured: false, featured_image: "" })}>
          নতুন {kindBn[kind]}
        </Button>
      </div>
      <ul className="divide-y rounded-xl border bg-card">
        {list.map((n) => (
          <li key={n.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              {n.featured_image && <img src={n.featured_image} alt={n.title} loading="lazy" className="aspect-square w-20 shrink-0 rounded border object-cover sm:w-28" />}
              <div className="min-w-0 break-words">
              <p className="font-medium">{n.title} {n.is_featured && <span className="rounded bg-signal px-1.5 py-0.5 text-[10px] text-signal-foreground">ফিচার্ড</span>}</p>
              <p className="text-xs text-muted-foreground">
                {n.archived_at ? "আর্কাইভ" : n.is_published ? "প্রকাশিত" : "খসড়া"} · {bnDate(n.published_at ?? n.created_at)}
              </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={async () => { const { error } = await supabase.from(kind).update({ is_published: !n.is_published }).eq("id", n.id); if (error) toast.error("অবস্থা পরিবর্তন হয়নি।"); else toast.success(n.is_published ? "আনপাবলিশ করা হয়েছে" : "প্রকাশিত হয়েছে"); refetch(); }}>
                {n.is_published ? "আনপাবলিশ" : "প্রকাশ"}
              </Button>
              <Button size="sm" variant="outline" onClick={() => setEdit(n)}>সম্পাদনা</Button>
              <Button size="sm" variant="ghost" onClick={async () => {
                const { error } = await supabase.from(kind).update({ archived_at: n.archived_at ? null : new Date().toISOString() }).eq("id", n.id); if (error) toast.error("আর্কাইভ পরিবর্তন হয়নি।"); else toast.success(n.archived_at ? "পুনরুদ্ধার হয়েছে" : "আর্কাইভ করা হয়েছে"); refetch();
              }}>{n.archived_at ? "পুনরুদ্ধার" : "আর্কাইভ"}</Button>
            </div>
          </li>
        ))}
        {!list.length && <li className="px-4 py-6 text-center text-sm text-muted-foreground">কোনো কনটেন্ট নেই।</li>}
      </ul>
    </div>
  );
}

function ContentEditor({ kind, item, onDone }: { kind: Kind; item: any; onDone: () => void }) {
  const [n, setN] = useState<any>(item);
  const isNew = !item.id;
  async function save() {
    if (!n.title.trim()) { toast.error("শিরোনাম দিন।"); return; }
    const row: any = { title: n.title.trim(), body: n.body || null, source_url: n.source_url || null, is_featured: !!n.is_featured, featured_image: n.featured_image || null };
    const q = isNew ? supabase.from(kind).insert(row) : supabase.from(kind).update(row).eq("id", item.id);
    const { error } = await q;
    if (error) { toast.error("সংরক্ষণ হয়নি।"); return; }
    toast.success("সংরক্ষিত হয়েছে"); onDone();
  }
  return (
    <div className="max-w-2xl space-y-3 py-4">
      <Input value={n.title} placeholder="শিরোনাম" onChange={(e) => setN({ ...n, title: e.target.value })} />
      <Textarea value={n.body ?? ""} rows={6} placeholder="বিস্তারিত" onChange={(e) => setN({ ...n, body: e.target.value })} />
      <MediaPicker value={n.featured_image ?? ""} label="ফিচার্ড ছবির লিংক" onChange={value => setN({ ...n, featured_image: value })} />
      {n.featured_image && <img src={n.featured_image} alt={n.title || 'সংবাদের ছবি'} className="aspect-video w-full rounded border object-contain bg-muted" />}
      <Input value={n.source_url ?? ""} placeholder="উৎস লিংক" onChange={(e) => setN({ ...n, source_url: e.target.value })} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={!!n.is_featured} onChange={(e) => setN({ ...n, is_featured: e.target.checked })} /> ফিচার্ড কনটেন্ট
      </label>
      <div className="flex gap-2">
        <Button onClick={save}>সংরক্ষণ</Button>
        <Button variant="outline" onClick={onDone}>বাতিল</Button>
      </div>
    </div>
  );
}
