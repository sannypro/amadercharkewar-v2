import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { bnDate, bnNum } from "@/lib/bn";

export function NextPhase({ title }: { title: string }) {
  return (
    <div className="my-4 rounded-xl border border-dashed bg-card p-8 text-center">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">পরবর্তী ধাপে আসছে।</p>
    </div>
  );
}

export function OverviewAdmin() {
  const { data } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: async () => {
      const c = async (t: "wards" | "villages" | "complaints" | "profiles" | "audit_logs") =>
        (await supabase.from(t).select("id", { count: "exact", head: true })).count ?? 0;
      const pending = (await supabase.from("complaints").select("id", { count: "exact", head: true }).eq("status", "submitted")).count ?? 0;
      return { wards: await c("wards"), villages: await c("villages"), complaints: await c("complaints"), pending, users: await c("profiles"), audit: await c("audit_logs") };
    },
  });
  const items = [
    ["ওয়ার্ড", data?.wards], ["গ্রাম", data?.villages], ["মোট অভিযোগ", data?.complaints],
    ["নতুন অভিযোগ", data?.pending], ["ব্যবহারকারী", data?.users], ["অডিট রেকর্ড", data?.audit],
  ] as const;
  return (
    <div className="grid grid-cols-2 gap-3 py-4 sm:grid-cols-3">
      {items.map(([l, v]) => (
        <div key={l} className="rounded-xl border bg-card p-4">
          <p className="font-display text-3xl font-bold text-primary">{v === undefined ? "…" : bnNum(v)}</p>
          <p className="text-sm text-muted-foreground">{l}</p>
        </div>
      ))}
    </div>
  );
}

export function WardsAdmin() {
  const { data, refetch } = useQuery({
    queryKey: ["admin-wards"],
    queryFn: async () => (await supabase.from("wards").select("*, villages(id)").order("number")).data ?? [],
  });
  return <ul className="divide-y py-4">{data?.map((w) => <WardRow key={w.id} w={w} onDone={refetch} />)}</ul>;
}

function WardRow({ w, onDone }: { w: { id: string; number: number; name_bn: string; villages: { id: string }[] | null }; onDone: () => void }) {
  const [name, setName] = useState(w.name_bn);
  return (
    <li className="flex flex-wrap items-center gap-2 py-2">
      <span className="w-10 text-sm text-muted-foreground">#{bnNum(w.number)}</span>
      <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className="max-w-xs flex-1" />
      <span className="text-xs text-muted-foreground">{bnNum(w.villages?.length ?? 0)} গ্রাম</span>
      <Button size="sm" variant="outline" disabled={!name.trim() || name === w.name_bn} onClick={async () => {
        const { error } = await supabase.from("wards").update({ name_bn: name.trim() }).eq("id", w.id);
        if (error) { toast.error("সংরক্ষণ হয়নি"); return; }
        toast.success("সংরক্ষিত"); onDone();
      }}>সংরক্ষণ</Button>
    </li>
  );
}

const ROLES = ["editor", "moderator", "representative", "resident"] as const;
const roleLabel: Record<string, string> = { super_admin: "প্রধান প্রশাসক", editor: "সম্পাদক", moderator: "মডারেটর", representative: "জনপ্রতিনিধি", resident: "বাসিন্দা" };

export function UsersAdmin() {
  const { data, refetch } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const [{ data: p }, { data: r }, { data: u }] = await Promise.all([
        supabase.from("profiles").select("id, email, display_name, created_at").order("created_at"),
        supabase.from("user_roles").select("user_id, role"),
        supabase.auth.getUser(),
      ]);
      return { me: u.user?.id, users: (p ?? []).map((x) => ({ ...x, roles: (r ?? []).filter((y) => y.user_id === x.id).map((y) => y.role as string) })) };
    },
  });
  async function toggle(id: string, role: (typeof ROLES)[number], grant: boolean) {
    const { error } = await supabase.rpc("set_user_role", { _user_id: id, _role: role, _grant: grant });
    if (error) { toast.error("ভূমিকা পরিবর্তন হয়নি"); return; }
    toast.success("হালনাগাদ হয়েছে"); refetch();
  }
  return (
    <div className="space-y-3 py-4">
      <p className="text-sm text-muted-foreground">নতুন ব্যবহারকারী যোগ করতে হয় ব্যাকএন্ডের Users অংশ থেকে। জনপ্রতিনিধি অ্যাকাউন্ট পরবর্তী ধাপে সক্রিয় হবে।</p>
      {data?.users.map((u) => (
        <div key={u.id} className="rounded-xl border bg-card p-4">
          <p className="font-medium">{u.email}</p>
          <p className="text-xs text-muted-foreground">যোগদান: {bnDate(u.created_at)} · {u.roles.map((r) => roleLabel[r]).join(", ") || "কোনো ভূমিকা নেই"}</p>
          {u.id !== data.me && !u.roles.includes("super_admin") && (
            <div className="mt-2 flex flex-wrap gap-2">
              {ROLES.map((r) => {
                const has = u.roles.includes(r);
                return <Button key={r} size="sm" variant={has ? "default" : "outline"} onClick={() => toggle(u.id, r, !has)}>{roleLabel[r]}</Button>;
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

const SETTINGS: Record<string, string> = {
  site_name: "ওয়েবসাইটের নাম",
  site_tagline: "স্লোগান",
  logo_url: "লোগো URL",
  contact_email: "যোগাযোগ ইমেইল",
  contact_phone: "যোগাযোগ ফোন",
  facebook_url: "ফেসবুক পেজ লিংক",
  footer_text: "ফুটার লেখা",
  disclaimer: "দায়মুক্তি (ডিসক্লেইমার)",
  beta_notice: "বেটা নোটিশ লেখা",
  maintenance_mode: "মেইনটেন্যান্স মোড (on/off)",
};

export const SEO_SETTINGS: Record<string, string> = {
  seo_site_title: "ডিফল্ট SEO শিরোনাম",
  seo_site_description: "ডিফল্ট মেটা বিবরণ",
  seo_og_image: "ডিফল্ট OG ছবির URL",
};

export function SeoAdmin() {
  const { data, refetch } = useQuery({ queryKey: ["admin-settings"], queryFn: async () => (await supabase.from("site_settings").select("key, value")).data ?? [] });
  const [vals, setVals] = useState<Record<string, string>>({});
  if (!data) return null;
  return (
    <div className="max-w-lg space-y-3 py-4">
      <p className="text-sm text-muted-foreground">পেজ-নির্দিষ্ট SEO তথ্য পেজ এডিটরে পাওয়া যাবে। এখানে সাইট-ব্যাপী ডিফল্ট মান দিন।</p>
      {Object.entries(SEO_SETTINGS).map(([k, l]) => (
        <div key={k} className="space-y-1">
          <p className="text-sm font-medium">{l}</p>
          <Input value={vals[k] ?? data.find((d) => d.key === k)?.value ?? ""} maxLength={300} onChange={(e) => setVals({ ...vals, [k]: e.target.value })} />
        </div>
      ))}
      <Button onClick={async () => {
        const rows = Object.entries(vals).map(([key, value]) => ({ key, value: value.trim() || null }));
        if (!rows.length) return;
        const { error } = await supabase.from("site_settings").upsert(rows);
        if (error) { toast.error("সংরক্ষণ হয়নি"); return; }
        toast.success("সংরক্ষিত"); setVals({}); refetch();
      }}>সংরক্ষণ</Button>
    </div>
  );
}

export function SettingsAdmin() {
  const { data, refetch } = useQuery({ queryKey: ["admin-settings"], queryFn: async () => (await supabase.from("site_settings").select("key, value")).data ?? [] });
  const [vals, setVals] = useState<Record<string, string>>({});
  if (!data) return null;
  return (
    <div className="max-w-lg space-y-3 py-4">
      {Object.entries(SETTINGS).map(([k, l]) => (
        <div key={k} className="space-y-1">
          <p className="text-sm font-medium">{l}</p>
          <Input value={vals[k] ?? data.find((d) => d.key === k)?.value ?? ""} maxLength={200} onChange={(e) => setVals({ ...vals, [k]: e.target.value })} />
        </div>
      ))}
      <Button onClick={async () => {
        const rows = Object.entries(vals).map(([key, value]) => ({ key, value: value.trim() || null }));
        if (!rows.length) return;
        const { error } = await supabase.from("site_settings").upsert(rows);
        if (error) { toast.error("সংরক্ষণ হয়নি"); return; }
        toast.success("সংরক্ষিত"); setVals({}); refetch();
      }}>সংরক্ষণ</Button>
    </div>
  );
}
