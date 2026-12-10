import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Switch } from "@/components/ui/switch";
import { roleLabel } from "./TeamAdmin";

const PERMISSIONS: Record<string, string> = {
  view: "দেখা", create: "তৈরি", edit: "সম্পাদনা", delete: "মুছে ফেলা", archive: "আর্কাইভ", restore: "পুনরুদ্ধার",
  publish: "প্রকাশ", unpublish: "আনপাবলিশ",
  manage_homepage: "হোমপেজ", manage_pages: "পেজ", manage_menus: "মেনু", manage_representatives: "জনপ্রতিনিধি",
  manage_wards: "ওয়ার্ড", manage_villages: "গ্রাম", manage_notices: "নোটিশ/সংবাদ", manage_media: "মিডিয়া",
  manage_documents: "নথি", manage_projects: "প্রকল্প", manage_finance: "আর্থিক", manage_settings: "সেটিংস",
  manage_users: "ব্যবহারকারী", manage_roles: "ভূমিকা", view_audit: "অডিট লগ",
  view_complaints: "অভিযোগ দেখা", review_complaints: "অভিযোগ পর্যালোচনা",
  recommend_approval: "অনুমোদনের সুপারিশ", recommend_rejection: "প্রত্যাখ্যানের সুপারিশ",
};
const ROLES = ["editor", "content_editor", "moderator", "complaint_reviewer", "representative", "resident"] as const;

export function PermissionsAdmin() {
  const { data, refetch } = useQuery({
    queryKey: ["admin-perms"],
    queryFn: async () => (await supabase.from("role_permissions").select("role, permission")).data ?? [],
  });
  const has = (role: string, perm: string) => (data ?? []).some((r) => r.role === role && r.permission === perm);

  async function toggle(role: string, perm: string, on: boolean) {
    const q = on
      ? supabase.from("role_permissions").insert({ role: role as any, permission: perm })
      : supabase.from("role_permissions").delete().eq("role", role as any).eq("permission", perm);
    const { error } = await q;
    if (error) { toast.error("পরিবর্তন হয়নি"); return; }
    refetch();
  }

  return (
    <div className="space-y-3 py-4">
      <p className="text-sm text-muted-foreground">
        প্রধান প্রশাসকের সব অনুমতি স্বয়ংক্রিয়ভাবে থাকে এবং তা পরিবর্তন করা যায় না। অনুমতিগুলো ব্যাকএন্ডে (RLS) প্রয়োগ হয়।
      </p>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b text-left">
              <th className="p-3">অনুমতি</th>
              {ROLES.map((r) => <th key={r} className="p-3 text-center">{roleLabel[r]}</th>)}
            </tr>
          </thead>
          <tbody>
            {Object.entries(PERMISSIONS).map(([perm, label]) => (
              <tr key={perm} className="border-b last:border-0">
                <td className="p-3">{label}</td>
                {ROLES.map((r) => (
                  <td key={r} className="p-3 text-center">
                    <Switch checked={has(r, perm)} onCheckedChange={(v) => toggle(r, perm, v)} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
