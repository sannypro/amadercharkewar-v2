import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { bnDate } from "@/lib/bn";
import { MediaPicker } from './MediaPicker';

const statusBn: Record<string, string> = { current: "বর্তমান", former: "সাবেক", archived: "আর্কাইভ" };
const verBn: Record<string, string> = { unverified: "যাচাই হয়নি", preliminary: "প্রাথমিক", verified: "যাচাইকৃত" };

const empty = { position: "", name_bn: "", ward_id: "", term: "", term_start: "", term_end: "", responsibilities: "", photo_url: "", source_url: "", verification_status: "unverified", status: "current" };

export function RepsAdmin() {
  const { data, refetch } = useQuery({
    queryKey: ["admin-reps"],
    queryFn: async () => (await supabase.from("representatives").select("*, wards(number)").order("created_at", { ascending: false })).data ?? [],
  });
  const wards = useQuery({ queryKey: ["admin-wards-list"], queryFn: async () => (await supabase.from("wards").select("id, number, name_bn").order("number")).data ?? [] });
  const [edit, setEdit] = useState<any>(null);
  const [filter, setFilter] = useState("");

  if (edit) return <RepEditor rep={edit} wards={wards.data ?? []} onDone={() => { setEdit(null); refetch(); }} />;

  const list = (data ?? []).filter((r) => !filter || r.status === filter);
  return (
    <div className="space-y-3 py-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={() => setEdit({ ...empty })}>নতুন প্রতিনিধি যোগ করুন</Button>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-9 rounded-md border bg-background px-2 text-sm">
          <option value="">সব অবস্থা</option>
          {Object.entries(statusBn).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <p className="text-xs text-muted-foreground">কোনো ব্যক্তির তথ্য যাচাই ছাড়া প্রকাশ করবেন না। সাবেক প্রতিনিধিদের রেকর্ড মুছবেন না — অবস্থা "সাবেক" করুন।</p>
      <ul className="divide-y rounded-xl border bg-card">
        {list.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div>
              <p className="font-medium">{r.name_bn || "(নামহীন)"} <span className="text-sm text-muted-foreground">— {r.position}</span></p>
              <p className="text-xs text-muted-foreground">
                {r.wards?.number ? `ওয়ার্ড ${r.wards.number} · ` : ""}{statusBn[r.status] ?? r.status} · {verBn[r.verification_status]} · {bnDate(r.updated_at)}
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={() => setEdit({ ...r, term_start: r.term_start ?? "", term_end: r.term_end ?? "", ward_id: r.ward_id ?? "" })}>সম্পাদনা</Button>
          </li>
        ))}
        {!list.length && <li className="px-4 py-6 text-center text-sm text-muted-foreground">কোনো রেকর্ড নেই।</li>}
      </ul>
    </div>
  );
}

function RepEditor({ rep, wards, onDone }: { rep: any; wards: any[]; onDone: () => void }) {
  const [r, setR] = useState<any>(rep);
  const isNew = !rep.id;
  const set = (k: string, v: string) => setR({ ...r, [k]: v });

  async function save() {
    if (!r.position.trim() || !r.name_bn.trim()) { toast.error("পদবি ও নাম দিন।"); return; }
    const row: any = {
      position: r.position.trim(), name_bn: r.name_bn.trim(),
      ward_id: r.ward_id || null, term: r.term || null,
      term_start: r.term_start || null, term_end: r.term_end || null,
      responsibilities: r.responsibilities || null, photo_url: r.photo_url || null,
      source_url: r.source_url || null, verification_status: r.verification_status, status: r.status,
    };
    const q = isNew ? supabase.from("representatives").insert(row) : supabase.from("representatives").update(row).eq("id", rep.id);
    const { error } = await q;
    if (error) { toast.error("সংরক্ষণ হয়নি।"); return; }
    toast.success("সংরক্ষিত হয়েছে"); onDone();
  }

  return (
    <div className="max-w-2xl space-y-3 py-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1"><p className="text-sm font-medium">নাম (বাংলা)</p><Input value={r.name_bn} onChange={(e) => set("name_bn", e.target.value)} /></div>
        <div className="space-y-1"><p className="text-sm font-medium">পদবি</p><Input value={r.position} placeholder="চেয়ারম্যান / ওয়ার্ড সদস্য / সংরক্ষিত মহিলা সদস্য" onChange={(e) => set("position", e.target.value)} /></div>
        <div className="space-y-1"><p className="text-sm font-medium">ওয়ার্ড</p>
          <select value={r.ward_id} onChange={(e) => set("ward_id", e.target.value)} className="h-9 w-full rounded-md border bg-background px-2 text-sm">
            <option value="">—</option>
            {wards.map((w) => <option key={w.id} value={w.id}>ওয়ার্ড {w.number} — {w.name_bn}</option>)}
          </select>
        </div>
        <div className="space-y-1"><p className="text-sm font-medium">মেয়াদ (লেখা)</p><Input value={r.term ?? ""} placeholder="২০২১–২০২৬" onChange={(e) => set("term", e.target.value)} /></div>
        <div className="space-y-1"><p className="text-sm font-medium">মেয়াদ শুরু</p><Input type="date" value={r.term_start} onChange={(e) => set("term_start", e.target.value)} /></div>
        <div className="space-y-1"><p className="text-sm font-medium">মেয়াদ শেষ</p><Input type="date" value={r.term_end} onChange={(e) => set("term_end", e.target.value)} /></div>
        <div className="space-y-1"><p className="text-sm font-medium">অবস্থা</p>
          <select value={r.status} onChange={(e) => set("status", e.target.value)} className="h-9 w-full rounded-md border bg-background px-2 text-sm">
            {Object.entries(statusBn).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="space-y-1"><p className="text-sm font-medium">যাচাই অবস্থা</p>
          <select value={r.verification_status} onChange={(e) => set("verification_status", e.target.value)} className="h-9 w-full rounded-md border bg-background px-2 text-sm">
            {Object.entries(verBn).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="space-y-1"><p className="text-sm font-medium">ছবির URL</p><MediaPicker value={r.photo_url ?? ""} onChange={value => set("photo_url", value)} /></div>
        <div className="space-y-1"><p className="text-sm font-medium">তথ্যসূত্র URL</p><Input value={r.source_url ?? ""} onChange={(e) => set("source_url", e.target.value)} /></div>
      </div>
      <div className="space-y-1"><p className="text-sm font-medium">দায়িত্ব / বিবরণ</p><Textarea value={r.responsibilities ?? ""} onChange={(e) => set("responsibilities", e.target.value)} /></div>
      <div className="flex gap-2">
        <Button onClick={save}>সংরক্ষণ</Button>
        <Button variant="outline" onClick={onDone}>বাতিল</Button>
      </div>
    </div>
  );
}
