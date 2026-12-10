import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { bnDate } from "@/lib/bn";

const tableBn: Record<string, string> = { pages: "পেজ", homepage_sections: "হোমপেজ সেকশন", news: "সংবাদ", notices: "নোটিশ", projects: "প্রকল্প", financial_records: "আর্থিক", representatives: "জনপ্রতিনিধি" };

export function VersionsAdmin() {
  const [table, setTable] = useState("pages");
  const { data, refetch } = useQuery({
    queryKey: ["admin-versions", table],
    queryFn: async () =>
      (await supabase.from("content_versions").select("*").eq("table_name", table).order("created_at", { ascending: false }).limit(50)).data ?? [],
  });
  const [open, setOpen] = useState<any>(null);

  async function restore(v: any) {
    if (!confirm("এই সংস্করণে ফিরে যাবেন? বর্তমান কনটেন্ট একটি নতুন সংস্করণ হিসেবে সংরক্ষিত হবে।")) return;
    const snap = { ...v.snapshot };
    delete snap.id; delete snap.created_at; delete snap.updated_at;
    if (v.table_name === "pages") { const {data: current}=await supabase.from("pages").select("id").eq("id",v.record_id).maybeSingle(); if(!current){toast.error("রেকর্ডটি আর নেই।");return;} }
    const restored = v.table_name === "pages" ? { draft_content: snap } : { ...snap, ...( ["projects","financial_records","representatives"].includes(v.table_name) ? {is_published:false,workflow_state:"draft"} : {}) };
    const { error, data: rows } = await supabase.from(v.table_name as any).update(restored).eq("id", v.record_id).select("id");
    if (error || !rows?.length) { toast.error("পুনরুদ্ধার হয়নি — রেকর্ডটি হয়তো মুছে গেছে।"); return; }
    toast.success("পূর্বের সংস্করণ পুনরুদ্ধার হয়েছে"); refetch();
  }

  return (
    <div className="space-y-3 py-4">
      <div className="flex gap-2">
        {Object.entries(tableBn).map(([k, v]) => (
          <Button key={k} size="sm" variant={table === k ? "default" : "outline"} onClick={() => setTable(k)}>{v}</Button>
        ))}
      </div>
      <ul className="divide-y rounded-xl border bg-card">
        {(data ?? []).map((v) => (
          <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
            <div>
              <p className="font-medium">{(v.snapshot as any)?.title_bn ?? (v.snapshot as any)?.title ?? (v.snapshot as any)?.heading ?? v.record_id.slice(0, 8)}</p>
              <p className="text-xs text-muted-foreground">{v.action} · {bnDate(v.created_at)}</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => setOpen(open?.id === v.id ? null : v)}>{open?.id === v.id ? "লুকান" : "বিস্তারিত"}</Button>
              <Button size="sm" variant="outline" onClick={() => restore(v)}>এই সংস্করণে ফিরুন</Button>
            </div>
            {open?.id === v.id && (
              <pre className="mt-2 max-h-60 w-full overflow-auto rounded-lg bg-muted p-3 text-xs">{JSON.stringify(v.snapshot, null, 2)}</pre>
            )}
          </li>
        ))}
        {!data?.length && <li className="px-4 py-6 text-center text-sm text-muted-foreground">এই ধরনের কনটেন্টের কোনো পূর্ববর্তী সংস্করণ নেই।</li>}
      </ul>
    </div>
  );
}
