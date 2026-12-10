import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useFeatureFlags, type FeatureFlag } from "@/lib/controls";
import { Loading, ErrorState } from "@/components/site/States";
import { bnDate } from "@/lib/bn";
import { MSG } from "@/lib/ui-messages";

const stateLabel: Record<string, string> = { enabled: "সক্রিয়", hidden: "মেনু থেকে লুকানো", maintenance: "রক্ষণাবেক্ষণ", disabled: "বন্ধ" };
const DEPENDENCIES: Record<string, string> = {
  complaint_submission: "অভিযোগ জমা বন্ধ করলেও ট্র্যাকিং, চ্যাট ও প্রশাসনিক ব্যবস্থাপনা চালু থাকবে।",
  public_qa: "প্রশ্নোত্তর বন্ধ করলে নতুন প্রশ্ন জমা বন্ধ হবে; প্রকাশিত উত্তরও দেখা যাবে না।",
  registration: "নিবন্ধন বন্ধ করলে নতুন অ্যাকাউন্ট তৈরি বন্ধ হবে; বিদ্যমান ব্যবহারকারীরা লগইন করতে পারবেন।",
};

export function WebsiteControlsAdmin() {
  const { data, isLoading, isError, refetch } = useFeatureFlags();
  const [edit, setEdit] = useState<FeatureFlag | null>(null);
  const [confirm, setConfirm] = useState<{ flag: FeatureFlag; state: FeatureFlag["state"] } | null>(null);
  const [busy, setBusy] = useState(false);

  async function apply(key: string, state: string, maintenance?: string | null, unavailable?: string | null): Promise<void> {
    setBusy(true);
    const { error } = await supabase.rpc("set_feature_flag", {
      _key: key, _state: state,
      ...(maintenance ? { _maintenance_message: maintenance } : {}),
      ...(unavailable ? { _unavailable_message: unavailable } : {}),
    });
    setBusy(false);
    if (error) { toast.error(error.message.includes("super admin") ? MSG.permissionDenied : MSG.saveFailed); return; }
    toast.success(MSG.saved);
    setConfirm(null); setEdit(null); refetch();
  }

  if (isLoading) return <Loading />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;

  return (
    <div className="space-y-3 py-4">
      <p className="text-sm text-muted-foreground">
        পাবলিক ওয়েবসাইটের যেকোনো সুবিধা এখান থেকে চালু বা বন্ধ করুন। কিছু বন্ধ করলে কোনো তথ্য মুছে যায় না — যেকোনো সময় আবার চালু করা যায়। প্রতিটি পরিবর্তন অডিট লগে রেকর্ড হয়।
      </p>
      <ul className="divide-y rounded-xl border bg-card">
        {(data ?? []).map((f) => (
          <li key={f.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate font-medium">{f.label_bn}</p>
              <p className="truncate text-xs text-muted-foreground">{f.description} · হালনাগাদ: {bnDate(f.updated_at)}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${f.state === "enabled" ? "bg-secondary text-secondary-foreground" : f.state === "hidden" ? "bg-muted text-muted-foreground" : "bg-signal/15 text-signal"}`}>
                {stateLabel[f.state]}
              </span>
              <Button size="sm" variant="outline" onClick={() => setEdit(f)}>পরিবর্তন</Button>
            </div>
          </li>
        ))}
      </ul>

      {edit && (
        <div className="space-y-3 rounded-xl border bg-card p-4">
          <p className="font-semibold">{edit.label_bn}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {(["enabled", "hidden", "maintenance", "disabled"] as const).map((s) => (
              <label key={s} className={`flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm ${edit.state === s ? "border-primary bg-accent" : ""}`}>
                <input type="radio" name="state" checked={edit.state === s} onChange={() => setEdit({ ...edit, state: s })} />
                {stateLabel[s]}
              </label>
            ))}
          </div>
          {edit.state === "maintenance" && (
            <Textarea value={edit.maintenance_message ?? ""} placeholder="রক্ষণাবেক্ষণ বার্তা (দর্শকদের দেখানো হবে)" onChange={(e) => setEdit({ ...edit, maintenance_message: e.target.value })} />
          )}
          {edit.state === "disabled" && (
            <Textarea value={edit.unavailable_message ?? ""} placeholder="বন্ধ অবস্থার বার্তা (দর্শকদের দেখানো হবে)" onChange={(e) => setEdit({ ...edit, unavailable_message: e.target.value })} />
          )}
          {DEPENDENCIES[edit.key] && edit.state !== "enabled" && (
            <p className="rounded-lg bg-warning/15 p-3 text-sm">{DEPENDENCIES[edit.key]}</p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" disabled={busy} onClick={() => {
              if (edit.state === "enabled") apply(edit.key, "enabled");
              else setConfirm({ flag: edit, state: edit.state });
            }}>সংরক্ষণ</Button>
            <Button size="sm" variant="outline" onClick={() => setEdit(null)}>বাতিল</Button>
          </div>
        </div>
      )}

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm?.flag.label_bn} — {stateLabel[confirm?.state ?? "disabled"]}?</AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.state === "hidden" && "সুবিধাটি চালু থাকবে, শুধু পাবলিক মেনু থেকে লুকানো হবে।"}
              {confirm?.state === "maintenance" && "দর্শকরা রক্ষণাবেক্ষণ বার্তা দেখবেন। কোনো তথ্য মুছে যাবে না।"}
              {confirm?.state === "disabled" && "দর্শকরা এই সুবিধাটি ব্যবহার করতে পারবেন না। কোনো তথ্য মুছে যাবে না এবং যেকোনো সময় আবার চালু করা যাবে।"}
              {confirm && DEPENDENCIES[confirm.flag.key] ? ` ${DEPENDENCIES[confirm.flag.key]}` : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>বাতিল</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={() => confirm && apply(confirm.flag.key, confirm.state, confirm.flag.maintenance_message, confirm.flag.unavailable_message)}>
              নিশ্চিত করুন
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
