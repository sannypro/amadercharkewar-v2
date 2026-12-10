import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PUBLIC_CONTENT_KEYS } from '@/lib/public-queries';
import { useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { MediaPicker } from './MediaPicker';

const HERO_KEYS: Record<string, string> = {
  hero_title: "মূল শিরোনাম",
  hero_subtitle: "উপ-শিরোনাম (স্লোগান)",
  hero_intro: "ভূমিকা লেখা",
  hero_image: "মূল ছবির URL (খালি রাখলে ডিফল্ট ছবি)",
  hero_location: "অবস্থান লেখা",
};

export function HomepageAdmin() {
  const client = useQueryClient();
  const refreshPublic = () => Promise.all(PUBLIC_CONTENT_KEYS.map(queryKey => client.invalidateQueries({ queryKey })));
  const settings = useQuery({
    queryKey: ["admin-settings"],
    queryFn: async () => (await supabase.from("site_settings").select("key, value")).data ?? [],
  });
  const sections = useQuery({
    queryKey: ["admin-sections"],
    queryFn: async () => (await supabase.from("homepage_sections").select("*").order("sort_order")).data ?? [],
  });
  const [vals, setVals] = useState<Record<string, string>>({});

  async function saveHero() {
    const rows = Object.entries(vals).map(([key, value]) => ({ key, value: value.trim() || null }));
    if (!rows.length) return;
    const { error } = await supabase.from("site_settings").upsert(rows);
    if (error) { toast.error("সংরক্ষণ হয়নি"); return; }
    toast.success("হিরো সংরক্ষিত হয়েছে"); setVals({}); settings.refetch();
    await refreshPublic();
  }

  async function move(s: any, dir: -1 | 1) {
    const list = sections.data ?? [];
    const idx = list.findIndex((x) => x.id === s.id);
    const other = list[idx + dir];
    if (!other) return;
    await supabase.from("homepage_sections").update({ sort_order: other.sort_order }).eq("id", s.id);
    await supabase.from("homepage_sections").update({ sort_order: s.sort_order }).eq("id", other.id);
    sections.refetch();
    await refreshPublic();
  }

  return (
    <div className="space-y-8 py-4">
      <section className="space-y-3">
        <h3 className="font-semibold">হিরো অংশ</h3>
        <div className="max-w-lg space-y-3 rounded-xl border bg-card p-4">
          {Object.entries(HERO_KEYS).map(([k, l]) => (
            <div key={k} className="space-y-1">
              <p className="text-sm font-medium">{l}</p>
              {k === 'hero_image' ? <MediaPicker value={vals[k] ?? settings.data?.find(d => d.key === k)?.value ?? ''} onChange={value => setVals({ ...vals, [k]: value })} /> : k === "hero_intro" ? (
                <Textarea value={vals[k] ?? settings.data?.find((d) => d.key === k)?.value ?? ""} onChange={(e) => setVals({ ...vals, [k]: e.target.value })} />
              ) : (
                <Input value={vals[k] ?? settings.data?.find((d) => d.key === k)?.value ?? ""} maxLength={300} onChange={(e) => setVals({ ...vals, [k]: e.target.value })} />
              )}
            </div>
          ))}
          <Button onClick={saveHero} disabled={!Object.keys(vals).length}>সংরক্ষণ</Button>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">হোমপেজ সেকশন</h3>
          <Button size="sm" onClick={async () => {
            const key = `section-${Date.now()}`;
            const { error } = await supabase.from("homepage_sections").insert({ key, heading: "নতুন সেকশন", sort_order: (sections.data?.length ?? 0) + 1 });
            if (error) { toast.error("যোগ হয়নি"); return; }
            sections.refetch(); toast.success("সেকশন যোগ হয়েছে");
            await refreshPublic();
          }}>নতুন সেকশন</Button>
        </div>
        <div className="space-y-3">
          {(sections.data ?? []).map((s, i) => (
            <SectionRow key={s.id} s={s} idx={i} total={sections.data?.length ?? 0} onMove={move} onDone={() => { void sections.refetch(); void refreshPublic(); }} />
          ))}
          {!sections.data?.length && <p className="text-sm text-muted-foreground">কোনো কাস্টম সেকশন নেই। ডিফল্ট হোমপেজ দেখানো হচ্ছে।</p>}
        </div>
      </section>
    </div>
  );
}

function SectionRow({ s, idx, total, onMove, onDone }: { s: any; idx: number; total: number; onMove: (s: any, d: -1 | 1) => void; onDone: () => void }) {
  const [edit, setEdit] = useState<any>(null);
  async function save() {
    const { id, created_at, updated_at, ...rest } = edit;
    const { error } = await supabase.from("homepage_sections").update(rest).eq("id", id);
    if (error) { toast.error("সংরক্ষণ হয়নি"); return; }
    toast.success("সংরক্ষিত"); setEdit(null); onDone();
  }
  if (edit)
    return (
      <div className="space-y-2 rounded-xl border bg-card p-4">
        <Input value={edit.heading ?? ""} placeholder="শিরোনাম" onChange={(e) => setEdit({ ...edit, heading: e.target.value })} />
        <Textarea value={edit.body ?? ""} placeholder="বিস্তারিত" onChange={(e) => setEdit({ ...edit, body: e.target.value })} />
        <MediaPicker value={edit.image_url ?? ""} onChange={value => setEdit({ ...edit, image_url: value })} />
        <div className="grid gap-2 sm:grid-cols-2">
          <Input value={edit.cta_label ?? ""} placeholder="বাটনের লেখা" onChange={(e) => setEdit({ ...edit, cta_label: e.target.value })} />
          <Input value={edit.cta_link ?? ""} placeholder="বাটনের লিংক (/complaints/new)" onChange={(e) => setEdit({ ...edit, cta_link: e.target.value })} />
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={save}>সংরক্ষণ</Button>
          <Button size="sm" variant="outline" onClick={() => setEdit(null)}>বাতিল</Button>
        </div>
      </div>
    );
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-3">
      <div className="flex flex-col">
        <Button size="icon" variant="ghost" className="h-6" disabled={idx === 0} onClick={() => onMove(s, -1)} aria-label="উপরে"><ArrowUp className="size-4" /></Button>
        <Button size="icon" variant="ghost" className="h-6" disabled={idx === total - 1} onClick={() => onMove(s, 1)} aria-label="নিচে"><ArrowDown className="size-4" /></Button>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{s.heading || s.key}</p>
        <p className="truncate text-xs text-muted-foreground">{s.body}</p>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <span className="text-xs text-muted-foreground">{s.enabled ? "সক্রিয়" : "নিষ্ক্রিয়"}</span>
        <Switch checked={s.enabled} onCheckedChange={async (v) => { await supabase.from("homepage_sections").update({ enabled: v }).eq("id", s.id); onDone(); }} />
      </div>
      <Button size="sm" variant="outline" onClick={() => setEdit(s)}>সম্পাদনা</Button>
      <Button size="sm" variant="destructive" onClick={async () => {
        if (!confirm("সেকশনটি মুছে ফেলবেন?")) return;
        await supabase.from("homepage_sections").delete().eq("id", s.id); onDone();
      }}>মুছুন</Button>
    </div>
  );
}
