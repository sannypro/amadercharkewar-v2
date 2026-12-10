import { publicReadOptions, publicReadSignal } from "@/lib/public-read-policy";
import { RouteLoadError } from "@/components/site/RouteLoadError";
import { useContent } from '@/lib/cms/ContentProvider';
import { createFileRoute } from "@tanstack/react-router";
import { FeatureGate } from "@/lib/controls";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { preload } from "@/lib/public-queries";
import { useRef, useState } from "react";
import { useServerFn } from '@tanstack/react-start';
import { submitCitizenForm } from '@/lib/citizen-forms.functions';
import { questionPayload } from '@/lib/citizen-form-policy';
import { useCitizenForm } from '@/lib/use-citizen-form';
import { createSubmissionLock } from '@/lib/public-read-policy';
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Container, EmptyState, PageHeader } from "@/components/site/SiteLayout";
import { meta } from "@/components/site/StaticPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { bnDate } from "@/lib/bn";
import { ErrorState, Loading } from "@/components/site/States";

export const Route = createFileRoute("/questions")({
  head: ({ matches }) => { const values = matches[0]?.loaderData as Record<string,string> | undefined; const text = (key: string, fallback: string) => values?.[key] ?? fallback; return meta(text("routes.questions.001", "প্রশ্নোত্তর"), text("routes.questions.002", "জনপ্রতিনিধিদের কাছে প্রশ্ন করুন এবং যাচাইকৃত উত্তর দেখুন।")); },
  loader: ({ context }) => preload([context.queryClient.ensureQueryData(questionsQuery)]),
  errorComponent: RouteLoadError,
  notFoundComponent: RouteLoadError,
  component: () => { const text = useContent(); return <FeatureGate flag="public_qa" pageKey="questions" title={text("routes.questions.003", "প্রশ্নোত্তর")}><Questions /></FeatureGate>; },
});

const questionsQuery = queryOptions({
  ...publicReadOptions,
  queryKey: ["questions"],
  queryFn: async ({ signal }) => {
    const { data, error } = await supabase.from("questions").select("id, question, asker_name, created_at, answers(body, created_at, is_published)").eq("is_published", true).order("created_at", { ascending: false }).retry(false).abortSignal(publicReadSignal(signal));
    if (error) throw error;
    return data ?? [];
  },
});

function Questions() { const text = useContent(); 
  const submitFn = useServerFn(submitCitizenForm);
  const guard = useCitizenForm('question');
  const submitting = useRef(createSubmissionLock());
  const [q, setQ] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const { data, isLoading, isError, refetch } = useSuspenseQuery(questionsQuery);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (q.trim().length < 10) { toast.error("প্রশ্ন অন্তত ১০ অক্ষরের হতে হবে।"); return; }
    const payload = questionPayload.safeParse({ question: q.trim(), name });
    if (!payload.success) { toast.error('তথ্য যাচাই করে আবার চেষ্টা করুন।'); return; }
    if (!guard.ready || !submitting.current.acquire()) return;
    setBusy(true);
    try {
      const response = await submitFn({ data: { form: 'question', payload: payload.data, token: guard.token, honeypot: guard.honeypot } });
      if (!response.ok) { toast.error(response.message); void guard.refresh(); return; }
      setQ(''); setName(''); void guard.refresh();
      toast.success('প্রশ্ন জমা হয়েছে। মডারেশনের পর প্রকাশিত হবে।');
    } catch { toast.error('সংযোগে সমস্যা হয়েছে। জমা হয়েছে কি না যাচাই করে আবার চেষ্টা করুন।'); }
    finally { setBusy(false); submitting.current.release(); }
  }

  return (
    <>
      <PageHeader title={text("routes.questions.007", "প্রশ্নোত্তর")} subtitle="শুধু অনুমোদিত জনপ্রতিনিধিরা নিজেদের নামে উত্তর প্রকাশ করতে পারেন।" />
      <Container>
        <form onSubmit={submit} className="mx-auto mb-8 max-w-2xl space-y-3 rounded-2xl border bg-card p-5">
          <div hidden aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off" value={guard.honeypot} onChange={(e) => guard.setHoneypot(e.target.value)} /></div>
          <Textarea value={q} onChange={(e) => setQ(e.target.value)} rows={3} maxLength={1000} placeholder={text("routes.questions.009", "আপনার প্রশ্ন লিখুন…")} />
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder={text("routes.questions.010", "নাম (ঐচ্ছিক)")} />
          {guard.error && <div role="alert" className="text-sm text-signal">সংযোগে সমস্যা হয়েছে। <Button type="button" variant="outline" size="sm" onClick={() => void guard.refresh()}>আবার চেষ্টা করুন</Button></div>}
          <Button disabled={busy || !guard.ready}>{busy ? text("routes.questions.011", "জমা হচ্ছে…") : text("routes.questions.012", "প্রশ্ন জমা দিন")}</Button>
        </form>
        {isLoading ? <Loading rows={3} /> : isError ? <ErrorState onRetry={() => refetch()} /> : data?.length ? (
          <ul className="space-y-3">
            {data.map((x) => {
              const ans = x.answers?.filter((a) => a.is_published) ?? [];
              return (
                <li key={x.id} className="rounded-xl border bg-card p-4">
                  <p className="font-semibold">{x.question}</p>
                  <p className="text-xs text-muted-foreground">{x.asker_name ?? text("routes.questions.013", "নাম প্রকাশে অনিচ্ছুক")} · {bnDate(x.created_at)}</p>
                  {ans.length ? ans.map((a, i) => <p key={i} className="mt-3 rounded-lg bg-secondary p-3 text-sm">{a.body}<span className="block text-xs text-muted-foreground">{bnDate(a.created_at)}</span></p>)
                    : <p className="mt-2 text-xs text-signal">{text("routes.questions.014", "উত্তরের অপেক্ষায়")}</p>}
                </li>
              );
            })}
          </ul>
        ) : <EmptyState title={text("routes.questions.015", "এখনো কোনো প্রশ্ন প্রকাশিত হয়নি")} />}
      </Container>
    </>
  );
}
