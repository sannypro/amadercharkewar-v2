import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { usePageVisibility, type PageVisibility } from "@/lib/controls";
import { Loading, ErrorState } from "@/components/site/States";
import { bnDate } from "@/lib/bn";
import { MSG } from "@/lib/ui-messages";

export function PageVisibilityAdmin() {
  const { data, isLoading, isError, refetch } = usePageVisibility();
  const [edit, setEdit] = useState<PageVisibility | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(p: PageVisibility) {
    setBusy(true);
    const { error } = await supabase.rpc("set_page_visibility", {
      _route_key: p.route_key, _visible: p.visible, _nav_visible: p.nav_visible, _noindex: p.noindex,
      ...(p.unavailable_message ? { _unavailable_message: p.unavailable_message } : {}),
      ...(p.publish_at ? { _publish_at: p.publish_at } : {}),
      ...(p.hide_at ? { _hide_at: p.hide_at } : {}),
    });
    setBusy(false);
    if (error) { toast.error(error.message.includes("super admin") ? MSG.permissionDenied : MSG.saveFailed); return; }
    toast.success(MSG.saved); setEdit(null); refetch();
  }

  if (isLoading) return <Loading />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;

  return (
    <div className="space-y-3 py-4">
      <p className="text-sm text-muted-foreground">
        কোনো পেজ লুকালে তা মেনু ও তালিকা থেকে সরে যায় এবং সরাসরি লিংকেও আর দেখা যায় না — তবে পেজের সব কনটেন্ট সংরক্ষিত থাকে। আবার দৃশ্যমান করলে আগের URL-এই পেজটি ফিরে আসে।
      </p>
      <ul className="divide-y rounded-xl border bg-card">
        {(data ?? []).map((p) => (
          <li key={p.route_key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate font-medium">{p.title_bn}</p>
              <p className="truncate text-xs text-muted-foreground">
                {p.route_key} · {p.visible ? "দৃশ্যমান" : "লুকানো"}{!p.nav_visible && p.visible ? " · মেনুতে নেই" : ""}{p.noindex ? " · noindex" : ""} · {bnDate(p.updated_at)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Switch checked={p.visible} onCheckedChange={(v) => save({ ...p, visible: v, nav_visible: v ? p.nav_visible : false })} aria-label={`${p.title_bn} দৃশ্যমানতা`} />
              <Button size="sm" variant="outline" onClick={() => setEdit(p)}>বিস্তারিত</Button>
            </div>
          </li>
        ))}
      </ul>

      {edit && (
        <div className="space-y-3 rounded-xl border bg-card p-4">
          <p className="font-semibold">{edit.title_bn}</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="flex items-center gap-2 text-sm"><Switch checked={edit.visible} onCheckedChange={(v) => setEdit({ ...edit, visible: v })} /> দৃশ্যমান</label>
            <label className="flex items-center gap-2 text-sm"><Switch checked={edit.nav_visible} onCheckedChange={(v) => setEdit({ ...edit, nav_visible: v })} /> মেনুতে দেখান</label>
            <label className="flex items-center gap-2 text-sm"><Switch checked={edit.noindex} onCheckedChange={(v) => setEdit({ ...edit, noindex: v })} /> noindex</label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <p className="text-sm font-medium">নির্ধারিত প্রকাশ (ঐচ্ছিক)</p>
              <Input type="datetime-local" value={edit.publish_at?.slice(0, 16) ?? ""} onChange={(e) => setEdit({ ...edit, publish_at: e.target.value ? new Date(e.target.value).toISOString() : null })} />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">নির্ধারিত লুকানো (ঐচ্ছিক)</p>
              <Input type="datetime-local" value={edit.hide_at?.slice(0, 16) ?? ""} onChange={(e) => setEdit({ ...edit, hide_at: e.target.value ? new Date(e.target.value).toISOString() : null })} />
            </div>
          </div>
          {!edit.visible && (
            <Textarea value={edit.unavailable_message ?? ""} placeholder="লুকানো অবস্থায় দর্শকদের দেখানো বার্তা" onChange={(e) => setEdit({ ...edit, unavailable_message: e.target.value })} />
          )}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" disabled={busy} onClick={() => save(edit)}>সংরক্ষণ</Button>
            <Button size="sm" variant="outline" onClick={() => setEdit(null)}>বাতিল</Button>
          </div>
        </div>
      )}
    </div>
  );
}
