import { useContent } from '@/lib/cms/ContentProvider';
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { dashboardPathFor } from "@/lib/dashboard-path";
import { Container } from "@/components/site/SiteLayout";
import { meta } from "@/components/site/StaticPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/reset-password")({
  head: ({ matches }) => { const values = matches[0]?.loaderData as Record<string,string> | undefined; const text = (key: string, fallback: string) => values?.[key] ?? fallback; return meta(text("routes.reset.password.001", "নতুন পাসওয়ার্ড"), text("routes.reset.password.002", "নতুন পাসওয়ার্ড নির্ধারণ করুন।")); },
  component: Reset,
});

function Reset() { const text = useContent(); 
  const navigate = useNavigate();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function go(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (pw.length < 8) { setErr("পাসওয়ার্ড অন্তত ৮ অক্ষরের হতে হবে।"); return; }
    if (pw !== pw2) { setErr("দুটি পাসওয়ার্ড মিলছে না।"); return; }
    setBusy(true);
    const { data: upd, error } = await supabase.auth.updateUser({ password: pw });
    const dest = !error && upd.user ? await dashboardPathFor(upd.user.id) : "/my";
    setBusy(false);
    if (error) { setErr(/weak|pwned|leaked/i.test(error.message) ? "পাসওয়ার্ডটি দুর্বল বা ফাঁস হওয়া তালিকায় আছে। অন্য পাসওয়ার্ড দিন।" : "লিংকটি অবৈধ বা মেয়াদোত্তীর্ণ। আবার রিসেট লিংক চান।"); return; }
    toast.success("পাসওয়ার্ড পরিবর্তন হয়েছে।");
    navigate({ to: dest });
  }

  return (
    <Container>
      <form onSubmit={go} className="mx-auto max-w-sm space-y-4 rounded-2xl border bg-card p-6">
        <h1 className="text-2xl font-bold">{text("routes.reset.password.008", "নতুন পাসওয়ার্ড")}</h1>
        <div className="space-y-1.5"><Label>{text("routes.reset.password.009", "নতুন পাসওয়ার্ড")}</Label><Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} required /></div>
        <div className="space-y-1.5"><Label>{text("routes.reset.password.010", "আবার লিখুন")}</Label><Input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} required /></div>
        {err && <p className="rounded-md bg-signal/10 p-2 text-sm text-signal">{err}</p>}
        <Button className="w-full" disabled={busy}>{busy ? text("routes.reset.password.011", "সংরক্ষণ হচ্ছে…") : text("routes.reset.password.012", "পাসওয়ার্ড সংরক্ষণ")}</Button>
      </form>
    </Container>
  );
}
