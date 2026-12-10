import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { inviteTeamMember, listTeamMembers, revokeTeamAccess, setTeamMemberActive } from "@/lib/team.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { bnDate } from "@/lib/bn";

export const roleLabel: Record<string, string> = {
  super_admin: "প্রধান প্রশাসক", editor: "সম্পাদক", content_editor: "কনটেন্ট এডিটর", moderator: "মডারেটর",
  complaint_reviewer: "অভিযোগ পর্যালোচক", representative: "জনপ্রতিনিধি", resident: "বাসিন্দা",
};
const INVITABLE = ["editor", "content_editor", "moderator", "complaint_reviewer", "representative", "resident"] as const;
const inviteStatusBn: Record<string, string> = { pending: "অপেক্ষমাণ", accepted: "গৃহীত", revoked: "প্রত্যাহৃত" };

export function TeamAdmin() {
  const qc = useQueryClient();
  const listFn = useServerFn(listTeamMembers);
  const inviteFn = useServerFn(inviteTeamMember);
  const revokeFn = useServerFn(revokeTeamAccess);
  const activeFn = useServerFn(setTeamMemberActive);

  const { data } = useQuery({ queryKey: ["admin-team"], queryFn: () => listFn() });
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<(typeof INVITABLE)[number]>("content_editor");

  const invite = useMutation({
    mutationFn: () => inviteFn({ data: { email, role } }),
    onSuccess: () => { toast.success("আমন্ত্রণ পাঠানো হয়েছে"); setEmail(""); qc.invalidateQueries({ queryKey: ["admin-team"] }); },
    onError: (e) => toast.error(e.message),
  });
  const revoke = useMutation({
    mutationFn: (userId: string) => revokeFn({ data: { userId } }),
    onSuccess: () => { toast.success("প্রবেশাধিকার প্রত্যাহৃত"); qc.invalidateQueries({ queryKey: ["admin-team"] }); },
    onError: (e) => toast.error(e.message),
  });
  const toggleActive = useMutation({
    mutationFn: ({ userId, active }: { userId: string; active: boolean }) => activeFn({ data: { userId, active } }),
    onSuccess: () => { toast.success("অ্যাকাউন্ট হালনাগাদ হয়েছে"); qc.invalidateQueries({ queryKey: ["admin-team"] }); },
    onError: (e) => toast.error(e.message),
  });

  async function toggleRole(userId: string, r: string, grant: boolean) {
    const { error } = await supabase.rpc("set_user_role", { _user_id: userId, _role: r as any, _grant: grant });
    if (error) { toast.error("ভূমিকা পরিবর্তন হয়নি"); return; }
    toast.success("হালনাগাদ হয়েছে"); qc.invalidateQueries({ queryKey: ["admin-team"] });
  }

  return (
    <div className="space-y-6 py-4">
      <section className="space-y-2">
        <h3 className="font-semibold">টিম সদস্য আমন্ত্রণ</h3>
        <div className="grid gap-2 rounded-xl border bg-card p-4 sm:grid-cols-[1fr_200px_auto]">
          <Input type="email" value={email} placeholder="ইমেইল ঠিকানা" onChange={(e) => setEmail(e.target.value)} />
          <select value={role} onChange={(e) => setRole(e.target.value as any)} className="h-9 rounded-md border bg-background px-2 text-sm">
            {INVITABLE.map((r) => <option key={r} value={r}>{roleLabel[r]}</option>)}
          </select>
          <Button disabled={invite.isPending || !email.trim()} onClick={() => invite.mutate()}>আমন্ত্রণ পাঠান</Button>
        </div>
        <p className="text-xs text-muted-foreground">আমন্ত্রিত ব্যক্তি ইমেইলে লিংক পাবেন। প্রধান প্রশাসক ভূমিকা আমন্ত্রণে দেওয়া যায় না।</p>
      </section>

      <section className="space-y-2">
        <h3 className="font-semibold">আমন্ত্রণের তালিকা</h3>
        <ul className="divide-y rounded-xl border bg-card">
          {(data?.invites ?? []).map((i: any) => (
            <li key={i.id} className="flex items-center justify-between px-4 py-2 text-sm">
              <span>{i.email} <span className="text-muted-foreground">— {roleLabel[i.role]}</span></span>
              <span className="text-xs text-muted-foreground">{inviteStatusBn[i.status]} · {bnDate(i.created_at)}</span>
            </li>
          ))}
          {!data?.invites?.length && <li className="px-4 py-4 text-center text-sm text-muted-foreground">কোনো আমন্ত্রণ নেই।</li>}
        </ul>
      </section>

      <section className="space-y-2">
        <h3 className="font-semibold">সদস্যগণ</h3>
        <div className="space-y-3">
          {(data?.users ?? []).map((u: any) => {
            const isSuper = u.roles.includes("super_admin");
            return (
              <div key={u.id} className="rounded-xl border bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium">{u.email} {u.banned && <span className="rounded bg-destructive px-1.5 py-0.5 text-[10px] text-destructive-foreground">নিষ্ক্রিয়</span>}</p>
                    <p className="text-xs text-muted-foreground">যোগদান: {bnDate(u.created_at)} · {u.roles.map((r: string) => roleLabel[r]).join(", ") || "কোনো ভূমিকা নেই"}</p>
                  </div>
                  {!isSuper && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => toggleActive.mutate({ userId: u.id, active: u.banned })}>
                        {u.banned ? "সক্রিয় করুন" : "নিষ্ক্রিয় করুন"}
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => { if (confirm("এই ব্যবহারকারীর সব প্রশাসনিক ভূমিকা প্রত্যাহার করবেন?")) revoke.mutate(u.id); }}>
                        প্রবেশাধিকার প্রত্যাহার
                      </Button>
                    </div>
                  )}
                </div>
                {!isSuper && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {INVITABLE.map((r) => {
                      const has = u.roles.includes(r);
                      return <Button key={r} size="sm" variant={has ? "default" : "outline"} onClick={() => toggleRole(u.id, r, !has)}>{roleLabel[r]}</Button>;
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
