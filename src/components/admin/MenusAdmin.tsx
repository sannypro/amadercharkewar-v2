import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { safeUrl } from "@/lib/phase5/rules";
import { Switch } from "@/components/ui/switch";

export function MenusAdmin() {
  const client = useQueryClient();
  const { data, refetch: refetchAdmin } = useQuery({
    queryKey: ["admin-menu"],
    queryFn: async () => (await supabase.from("menu_items").select("*").order("sort_order")).data ?? [],
  });
  const refetch = async () => {
    await Promise.all([refetchAdmin(), client.invalidateQueries({ queryKey: ['menu-items'] })]);
  };
  const [form, setForm] = useState({ label: "", url: "", parent_id: "" });

  const roots = (data ?? []).filter((m) => !m.parent_id);
  const childrenOf = (id: string) => (data ?? []).filter((m) => m.parent_id === id);

  async function add() {
    if (!form.label.trim() || !safeUrl(form.url.trim())) { toast.error("লেবেল ও URL দিন।"); return; }
    const { error } = await supabase.from("menu_items").insert({
      label: form.label.trim(), url: form.url.trim(),
      parent_id: form.parent_id || null,
      sort_order: (data?.length ?? 0) + 1,
    });
    if (error) { toast.error("যোগ হয়নি"); return; }
    setForm({ label: "", url: "", parent_id: "" }); refetch(); toast.success("মেনু আইটেম যোগ হয়েছে");
  }

  async function move(m: any, dir: -1 | 1) {
    const siblings = (data ?? []).filter((x) => (x.parent_id ?? null) === (m.parent_id ?? null));
    const idx = siblings.findIndex((x) => x.id === m.id);
    const other = siblings[idx + dir];
    if (!other) return;
    const { error: e1 } = await supabase.from("menu_items").update({ sort_order: other.sort_order }).eq("id", m.id);
    if (e1) { toast.error("ক্রম পরিবর্তন হয়নি।"); refetch(); return; }
    const { error: e2 } = await supabase.from("menu_items").update({ sort_order: m.sort_order }).eq("id", other.id);
    if (e2) {
      await supabase.from("menu_items").update({ sort_order: m.sort_order }).eq("id", m.id);
      toast.error("ক্রম পরিবর্তন হয়নি।");
    }
    refetch();
  }

  function renderItem(m: any, depth: number) {
    const siblings = (data ?? []).filter((x) => (x.parent_id ?? null) === (m.parent_id ?? null));
    const idx = siblings.findIndex((x) => x.id === m.id);
    return (
      <li key={m.id}>
        <div className="flex flex-wrap items-center gap-2 py-2" style={{ paddingLeft: depth * 20 }}>
          <div className="flex flex-col">
            <Button size="icon" variant="ghost" className="h-5" disabled={idx === 0} onClick={() => move(m, -1)} aria-label="উপরে"><ArrowUp className="size-3" /></Button>
            <Button size="icon" variant="ghost" className="h-5" disabled={idx === siblings.length - 1} onClick={() => move(m, 1)} aria-label="নিচে"><ArrowDown className="size-3" /></Button>
          </div>
          <span className="font-medium">{m.label}</span>
          <span className="text-xs text-muted-foreground">{m.url}</span>
          <span className="ml-auto flex items-center gap-2">
            <Switch checked={m.enabled} onCheckedChange={async (v) => { const { error } = await supabase.from("menu_items").update({ enabled: v }).eq("id", m.id); if (error) toast.error("হালনাগাদ হয়নি।"); refetch(); }} />
            <Button size="sm" variant="destructive" onClick={async () => {
              if (!confirm("মেনু আইটেমটি মুছবেন?")) return;
              const { error } = await supabase.from("menu_items").delete().eq("id", m.id); refetch(); if (error) toast.error("মুছে ফেলা যায়নি।"); else toast.success("মুছে ফেলা হয়েছে");
            }}>মুছুন</Button>
          </span>
        </div>
        <ul>{childrenOf(m.id).map((c) => renderItem(c, depth + 1))}</ul>
      </li>
    );
  }

  return (
    <div className="space-y-4 py-4">
      <p className="text-sm text-muted-foreground">কাস্টম মেনু আইটেম যোগ করলে সেগুলো পাবলিক ওয়েবসাইটের মেনুতে ডিফল্ট আইটেমের পরে দেখাবে।</p>
      <div className="grid gap-2 rounded-xl border bg-card p-4 sm:grid-cols-[1fr_1fr_1fr_auto]">
        <Input value={form.label} placeholder="লেবেল (বাংলা)" onChange={(e) => setForm({ ...form, label: e.target.value })} />
        <Input value={form.url} placeholder="URL (/notices)" onChange={(e) => setForm({ ...form, url: e.target.value })} />
        <select value={form.parent_id} onChange={(e) => setForm({ ...form, parent_id: e.target.value })} className="h-9 rounded-md border bg-background px-2 text-sm">
          <option value="">মূল মেনু</option>
          {roots.map((r) => <option key={r.id} value={r.id}>{r.label}-এর নিচে</option>)}
        </select>
        <Button onClick={add}>যোগ করুন</Button>
      </div>
      <ul className="divide-y rounded-xl border bg-card px-4">
        {roots.map((r) => renderItem(r, 0))}
        {!roots.length && <li className="py-6 text-center text-sm text-muted-foreground">কোনো কাস্টম মেনু আইটেম নেই।</li>}
      </ul>
    </div>
  );
}
