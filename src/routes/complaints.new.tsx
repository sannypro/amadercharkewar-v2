import { useContent } from '@/lib/cms/ContentProvider';
import { createFileRoute, Link } from "@tanstack/react-router";
import { FeatureGate } from "@/lib/controls";
import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { createSubmissionLock } from '@/lib/public-read-policy';
import { CheckCircle2, Copy, Paperclip, X } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { submitCitizenForm } from '@/lib/citizen-forms.functions';
import { complaintPayload } from '@/lib/citizen-form-policy';
import { useCitizenForm } from '@/lib/use-citizen-form';
import { Container, PageHeader } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { villagesQuery } from "@/lib/queries";
import { uploadEvidence } from "@/lib/evidence.functions";
import { bnNum, complaintCategories } from "@/lib/bn";

export const Route = createFileRoute("/complaints/new")({
  head: ({ matches }) => { const values = matches[0]?.loaderData as Record<string,string> | undefined; const text = (key: string, fallback: string) => values?.[key] ?? fallback; return ({
    meta: [
      { title: text("routes.complaints.new.001", "অভিযোগ জমা দিন — আমাদের চরকেওয়ার") },
      { name: "description", content: text("routes.complaints.new.002", "চরকেওয়ার ইউনিয়নের যেকোনো সমস্যা নিয়ে অভিযোগ জমা দিন এবং ট্র্যাকিং নম্বর দিয়ে অগ্রগতি দেখুন।") },
      { property: "og:title", content: text("routes.complaints.new.003", "অভিযোগ জমা দিন") },
      { property: "og:description", content: text("routes.complaints.new.004", "নাম গোপন রেখে অভিযোগ জমা দেওয়ার সুযোগ আছে।") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }); },
  component: () => { const text = useContent(); return <FeatureGate flag="complaint_submission" pageKey="complaints_new" title={text("routes.complaints.new.005", "অভিযোগ করুন")}><NewComplaint /></FeatureGate>; },
});

const selectCls = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm";
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

function NewComplaint() { const text = useContent(); 
  const villages = useQuery(villagesQuery);
  const uploadFn = useServerFn(uploadEvidence);
  const submitFn = useServerFn(submitCitizenForm);
  const guard = useCitizenForm('complaint');
  const [f, setF] = useState({ title: "", description: "", category: complaintCategories[0] as string, village: "", location: "", name: "", phone: "", email: "", pin: "" });
  const [anon, setAnon] = useState(true);
  const [pub, setPub] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(createSubmissionLock());
  const [err, setErr] = useState("");
  const [done, setDone] = useState<{ tn: string; pin: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  function addFiles(list: FileList | null) {
    if (!list) return;
    const next = [...files];
    for (const file of Array.from(list)) {
      if (!ALLOWED.includes(file.type)) { setErr("শুধু ছবি (JPG/PNG/WebP) বা PDF সংযুক্ত করা যাবে।"); continue; }
      if (file.size > 10 * 1024 * 1024) { setErr("প্রতিটি ফাইল সর্বোচ্চ ১০MB হতে পারবে।"); continue; }
      if (next.length >= 5) { setErr("সর্বোচ্চ ৫টি ফাইল সংযুক্ত করা যাবে।"); break; }
      next.push(file);
    }
    setFiles(next);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (f.title.trim().length < 5) { setErr("শিরোনাম অন্তত ৫ অক্ষরের হতে হবে।"); return; }
    if (f.description.trim().length < 20) { setErr("বিস্তারিত বিবরণ অন্তত ২০ অক্ষরের হতে হবে।"); return; }
    if (!f.village) { setErr("গ্রাম নির্বাচন করুন।"); return; }
    if (!/^[0-9]{4,8}$/.test(f.pin)) { setErr("৪–৮ সংখ্যার একটি গোপন পিন দিন (ইংরেজি সংখ্যা)।"); return; }
    if (f.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) { setErr("সঠিক ইমেইল ঠিকানা দিন।"); return; }
    if (!guard.ready) { setErr('একটু অপেক্ষা করে আবার চেষ্টা করুন।'); return; }
    const payload = complaintPayload.safeParse({ ...f, wantsPublic: pub, anonymous: anon });
    if (!payload.success) { setErr('তথ্য যাচাই করে আবার চেষ্টা করুন।'); return; }
    if (!submitting.current.acquire()) return;
    setBusy(true);
    let tn: string;
    try {
      const response = await submitFn({ data: { form: 'complaint', payload: payload.data, token: guard.token, honeypot: guard.honeypot } });
      if (!response.ok) {
        submitting.current.release(); setBusy(false); setErr(response.message);
        void guard.refresh();
        return;
      }
      tn = response.result;
    } catch {
      submitting.current.release();
      setBusy(false);
      setErr('সংযোগে সমস্যা হয়েছে। জমা হয়েছে কি না যাচাই করে আবার চেষ্টা করুন।');
      return;
    }
    // Upload evidence files (best-effort; complaint is already saved)
    for (const file of files) {
      try {
        const base64 = await new Promise<string>((res, rej) => {
          const r = new FileReader();
          r.onload = () => res((r.result as string).split(",")[1] ?? "");
          r.onerror = rej;
          r.readAsDataURL(file);
        });
        await uploadFn({ data: { trackingNo: tn, pin: f.pin, fileName: file.name, contentType: file.type, base64 } });
      } catch { toast.error(`"${file.name}" আপলোড হয়নি — ট্র্যাকিং পেজ থেকে পরে যোগ করতে পারবেন।`); }
    }
    setBusy(false);
    setDone({ tn, pin: f.pin });
  }

  if (done)
    return (
      <Container>
        <div className="mx-auto max-w-lg rounded-2xl border bg-card p-8 text-center shadow-soft">
          <CheckCircle2 className="mx-auto size-12 text-primary" />
          <h1 className="mt-3 text-2xl font-bold">{text("routes.complaints.new.017", "অভিযোগ জমা হয়েছে")}</h1>
          <p className="mt-2 text-muted-foreground">নিচের ট্র্যাকিং নম্বর ও পিন দুটোই নিরাপদে সংরক্ষণ করুন। পিন ছাড়া অভিযোগের অবস্থা দেখা যাবে না — পিন পরে উদ্ধার করা সম্ভব নয়।</p>
          <div className="mt-4 space-y-2 text-left">
            <div className="flex items-center justify-between rounded-lg bg-secondary px-4 py-3">
              <div><p className="text-xs text-muted-foreground">{text("routes.complaints.new.019", "ট্র্যাকিং নম্বর")}</p><p className="font-mono text-lg font-bold tracking-wider">{done.tn}</p></div>
              <Button size="icon" variant="ghost" aria-label={text("routes.complaints.new.020", "কপি")} onClick={() => { navigator.clipboard.writeText(done.tn); toast.success(text("routes.complaints.new.021", "কপি হয়েছে")); }}><Copy className="size-4" /></Button>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-secondary px-4 py-3">
              <div><p className="text-xs text-muted-foreground">{text("routes.complaints.new.022", "গোপন পিন")}</p><p className="font-mono text-lg font-bold tracking-wider">{done.pin}</p></div>
              <Button size="icon" variant="ghost" aria-label={text("routes.complaints.new.023", "কপি")} onClick={() => { navigator.clipboard.writeText(done.pin); toast.success(text("routes.complaints.new.024", "কপি হয়েছে")); }}><Copy className="size-4" /></Button>
            </div>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">মডারেশনের আগে কোনো অভিযোগ প্রকাশিত হয় না।{f.email && " ইমেইল নিশ্চিতকরণ সেটআপ সম্পন্ন হলে ইমেইলে জানানো হবে।"}</p>
          <div className="mt-6 flex justify-center gap-2">
            <Button asChild><Link to="/track" search={{ tn: done.tn }}>{text("routes.complaints.new.027", "অবস্থা দেখুন")}</Link></Button>
            <Button asChild variant="outline"><Link to="/auth">{text("routes.complaints.new.028", "অ্যাকাউন্ট খুলুন")}</Link></Button>
          </div>
        </div>
      </Container>
    );

  return (
    <>
      <PageHeader title={text("routes.complaints.new.029", "অভিযোগ জমা দিন")} subtitle="আপনার তথ্য সুরক্ষিত থাকবে। চাইলে নাম গোপন রাখতে পারেন।" />
      <Container>
        <form onSubmit={submit} className="mx-auto max-w-2xl space-y-5 rounded-2xl border bg-card p-5 sm:p-8">
          <div hidden aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off" value={guard.honeypot} onChange={(e) => guard.setHoneypot(e.target.value)} /></div>
          <div className="space-y-1.5"><Label>{text("routes.complaints.new.031", "শিরোনাম *")}</Label><Input value={f.title} onChange={set("title")} maxLength={200} placeholder={text("routes.complaints.new.032", "যেমন: রাস্তার ভাঙা অংশ মেরামত প্রয়োজন")} /></div>
          <div className="space-y-1.5"><Label>{text("routes.complaints.new.033", "বিস্তারিত বিবরণ *")}</Label><Textarea value={f.description} onChange={set("description")} rows={6} maxLength={5000} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5"><Label>{text("routes.complaints.new.034", "বিভাগ *")}</Label>
              <select className={selectCls} value={f.category} onChange={set("category")}>{complaintCategories.map((c) => <option key={c}>{c}</option>)}</select>
            </div>
            <div className="space-y-1.5"><Label>{text("routes.complaints.new.035", "গ্রাম *")}</Label>
              <select className={selectCls} value={f.village} onChange={set("village")}>
                <option value="">{text("routes.complaints.new.036", "নির্বাচন করুন")}</option>
                {villages.data?.map((v) => <option key={v.id} value={v.id}>{v.name_bn} {text("routes.complaints.new.037", " (ওয়ার্ড ")}{bnNum(v.wards?.number)})</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-1.5"><Label>{text("routes.complaints.new.038", "নির্দিষ্ট স্থান বা ল্যাণ্ডমার্ক (ঐচ্ছিক)")}</Label><Input value={f.location} onChange={set("location")} maxLength={300} /></div>

          <div className="space-y-1.5">
            <Label>ছবি বা নথি সংযুক্ত করুন (ঐচ্ছিক, সর্বোচ্চ ৫টি)</Label>
            <input ref={fileRef} type="file" multiple accept={ALLOWED.join(",")} className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}><Paperclip className="size-4" /> {text("routes.complaints.new.040", " ফাইল যোগ করুন")}</Button>
              {files.map((file, i) => (
                <span key={i} className="flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs">
                  {file.name.slice(0, 24)}
                  <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))} aria-label={text("routes.complaints.new.041", "সরান")}><X className="size-3" /></button>
                </span>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">ছবি (JPG/PNG/WebP) বা PDF, প্রতিটি সর্বোচ্চ ১০MB। ফাইলগুলো সম্পূর্ণ ব্যক্তিগত থাকে।</p>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-muted p-3">
            <div><p className="font-medium">নাম গোপন রাখুন</p><p className="text-xs text-muted-foreground">চালু থাকলে আপনার নাম ও ফোন নম্বর সংরক্ষণ হবে না।</p></div>
            <Switch checked={anon} onCheckedChange={setAnon} />
          </div>
          {!anon && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5"><Label>{text("routes.complaints.new.045", "নাম")}</Label><Input value={f.name} onChange={set("name")} maxLength={100} /></div>
              <div className="space-y-1.5"><Label>{text("routes.complaints.new.046", "ফোন")}</Label><Input value={f.phone} onChange={set("phone")} maxLength={20} inputMode="tel" /></div>
            </div>
          )}
          <div className="space-y-1.5"><Label>{text("routes.complaints.new.047", "ইমেইল (ঐচ্ছিক)")}</Label><Input type="email" value={f.email} onChange={set("email")} maxLength={200} placeholder={text("routes.complaints.new.048", "অবস্থা জানানোর জন্য")} /></div>
          <div className="flex items-center justify-between rounded-lg bg-muted p-3">
            <div><p className="font-medium">জনসমক্ষে প্রকাশে সম্মতি</p><p className="text-xs text-muted-foreground">প্রধান প্রশাসক অনুমোদন করলে শিরোনাম ও বিবরণ প্রকাশিত হতে পারে। ব্যক্তিগত তথ্য কখনো প্রকাশ হয় না।</p></div>
            <Switch checked={pub} onCheckedChange={setPub} />
          </div>
          <div className="space-y-1.5"><Label>গোপন পিন * (৪–৮ সংখ্যা)</Label><Input value={f.pin} onChange={set("pin")} inputMode="numeric" maxLength={8} type="password" /><p className="text-xs text-muted-foreground">অভিযোগ ট্র্যাক করতে এই পিন লাগবে। পিন হারালে উদ্ধার করা যাবে না।</p></div>
          {err && <p className="rounded-md bg-signal/10 p-3 text-sm text-signal">{err}</p>}
          {guard.error && <div role="alert" className="text-sm text-signal">সংযোগে সমস্যা হয়েছে। <Button type="button" variant="outline" size="sm" onClick={() => void guard.refresh()}>আবার চেষ্টা করুন</Button></div>}
          <Button type="submit" variant="signal" size="lg" disabled={busy || !guard.ready} className="w-full">{busy ? text("routes.complaints.new.053", "জমা হচ্ছে…") : text("routes.complaints.new.054", "অভিযোগ জমা দিন")}</Button>
        </form>
      </Container>
    </>
  );
}
