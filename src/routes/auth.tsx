import { useContent } from '@/lib/cms/ContentProvider';
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { dashboardPathFor } from "@/lib/dashboard-path";
import { Container } from "@/components/site/SiteLayout";
import { meta } from "@/components/site/StaticPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFeatureFlags, flagState } from "@/lib/controls";

export const Route = createFileRoute("/auth")({
  head: ({ matches }) => { const values = matches[0]?.loaderData as Record<string,string> | undefined; const text = (key: string, fallback: string) => values?.[key] ?? fallback; return meta(text("routes.auth.001", "লগইন"), text("routes.auth.002", "আমাদের চরকেওয়ার লগইন ও নিবন্ধন।")); },
  component: Auth,
});

function errText(msg: string) {
  if (/invalid login/i.test(msg)) return "ইমেইল বা পাসওয়ার্ড সঠিক নয়।";
  if (/not confirmed/i.test(msg)) return "ইমেইল এখনো নিশ্চিত করা হয়নি। আপনার ইমেইলের লিংকে ক্লিক করুন।";
  if (/already registered/i.test(msg)) return "এই ইমেইলে অ্যাকাউন্ট আছে। লগইন করুন।";
  if (/weak|easy to guess/i.test(msg)) return "এই পাসওয়ার্ডটি সহজে অনুমানযোগ্য। আরও শক্তিশালী ও অনন্য পাসওয়ার্ড দিন।";
  if (/rate|too many/i.test(msg)) return "অনেকবার চেষ্টা হয়েছে, কিছুক্ষণ পরে আবার চেষ্টা করুন।";
  return "সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।";
}

function Auth() { const text = useContent(); 
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up" | "forgot">("in");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const flags = useFeatureFlags();
  const regOn = flagState(flags.data, "registration") === "enabled";

  useEffect(() => {
    let cancelled = false;
    supabase.auth.getUser().then(async ({ data }) => {
      if (cancelled || !data.user) return;
      const dest = await dashboardPathFor(data.user.id);
      if (!cancelled) navigate({ to: dest, replace: true });
    });
    return () => { cancelled = true; };
  }, [navigate]);

  async function go(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    if (mode === "in") {
      const { data: signed, error } = await supabase.auth.signInWithPassword({ email, password: pw });
      setBusy(false);
      if (error) { setErr(errText(error.message)); return; }
      navigate({ to: signed.user ? await dashboardPathFor(signed.user.id) : "/my" });
    } else if (mode === "up") {
      if (pw.length < 8) { setBusy(false); setErr("পাসওয়ার্ড অন্তত ৮ অক্ষরের হতে হবে।"); return; }
      const { error } = await supabase.auth.signUp({ email, password: pw, options: { data: { display_name: name.trim() } } });
      setBusy(false);
      if (error) { setErr(errText(error.message)); return; }
      toast.success("নিবন্ধন সম্পন্ন! আপনার ইমেইলে পাঠানো লিংকে ক্লিক করে অ্যাকাউন্ট নিশ্চিত করুন।");
      setMode("in");
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
      setBusy(false);
      if (error) { setErr(errText(error.message)); return; }
      toast.success("অ্যাকাউন্ট থাকলে পাসওয়ার্ড রিসেটের লিংক ইমেইলে পাঠানো হয়েছে।");
      setMode("in");
    }
  }

  return (
    <Container>
      <form onSubmit={go} className="mx-auto max-w-sm space-y-4 rounded-2xl border bg-card p-6">
        <h1 className="text-2xl font-bold">{mode === "in" ? text("routes.auth.012", "লগইন") : mode === "up" ? text("routes.auth.013", "নাগরিক নিবন্ধন") : text("routes.auth.014", "পাসওয়ার্ড ভুলে গেছেন")}</h1>
        {mode === "up" && !regOn && <p className="rounded-md bg-muted p-2 text-sm">নতুন নিবন্ধন এই মুহূর্তে বন্ধ আছে।</p>}
        {mode === "up" && (
          <div className="space-y-1.5"><Label>{text("routes.auth.016", "নাম")}</Label><Input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required /></div>
        )}
        <div className="space-y-1.5"><Label>{text("routes.auth.017", "ইমেইল")}</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
        {mode !== "forgot" && <div className="space-y-1.5"><Label>{text("routes.auth.018", "পাসওয়ার্ড")}</Label><Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} required /></div>}
        {err && <p className="rounded-md bg-signal/10 p-2 text-sm text-signal">{err}</p>}
        <Button className="w-full" disabled={busy || (mode === "up" && !regOn)}>{busy ? text("routes.auth.019", "অপেক্ষা করুন…") : mode === "in" ? text("routes.auth.020", "লগইন") : mode === "up" ? text("routes.auth.021", "নিবন্ধন করুন") : text("routes.auth.022", "রিসেট লিংক পাঠান")}</Button>
        <div className="flex justify-between text-sm">
          {(mode === "up" || regOn) && (
            <button type="button" className="text-primary" onClick={() => { setErr(""); setMode(mode === "up" ? "in" : "up"); }}>
              {mode === "up" ? text("routes.auth.023", "লগইনে ফিরে যান") : text("routes.auth.024", "নতুন অ্যাকাউন্ট খুলুন")}
            </button>
          )}
          <button type="button" className="text-primary" onClick={() => { setErr(""); setMode(mode === "forgot" ? "in" : "forgot"); }}>
            {mode === "forgot" ? text("routes.auth.025", "লগইনে ফিরে যান") : text("routes.auth.026", "পাসওয়ার্ড ভুলে গেছেন?")}
          </button>
        </div>
        <p className="text-xs text-muted-foreground">নিবন্ধনে শুধু নাগরিক (বাসিন্দা) অ্যাকাউন্ট তৈরি হয়। প্রশাসনিক ভূমিকা শুধু প্রধান প্রশাসক দিতে পারেন।</p>
      </form>
    </Container>
  );
}
