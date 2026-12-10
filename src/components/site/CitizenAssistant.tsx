import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { MessageCircleQuestion, X, Send, Landmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { askAssistant } from "@/lib/assistant/assistant.functions";
import { MAX_MESSAGE, type ChatTurn } from "@/lib/assistant/rules";
import { ASSISTANT_COOLDOWN_MS, canSendAssistant } from '@/lib/citizen-form-policy';

type Msg = ChatTurn & { actions?: { label: string; url: string }[] };
const QUICK = ["অভিযোগ কীভাবে করব?", "অভিযোগের অবস্থা কোথায় দেখব?", "ফুলতলা কোন ওয়ার্ডে?", "জনপ্রতিনিধিকে প্রশ্ন করব কীভাবে?"];

export function CitizenAssistant() {
  const ask = useServerFn(askAssistant);
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [cooling, setCooling] = useState(false);
  const lastSent = useRef<number | null>(null);
  const inFlight = useRef(false);
  const cooldownTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (cooldownTimer.current) clearTimeout(cooldownTimer.current); }, []);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [msgs, busy]);
  useEffect(() => { if (open && !busy) inputRef.current?.focus(); }, [open, busy]);

  async function send(q: string) {
    const message = q.trim().slice(0, MAX_MESSAGE);
    if (!message || inFlight.current || !canSendAssistant(lastSent.current, Date.now())) return;
    inFlight.current = true;
    lastSent.current = Date.now();
    setCooling(true);
    cooldownTimer.current = setTimeout(() => setCooling(false), ASSISTANT_COOLDOWN_MS);
    const history = msgs.map(({ role, content }) => ({ role, content }));
    setMsgs((m) => [...m, { role: "user", content: message }]);
    setText(""); setBusy(true);
    try {
      const r = await ask({ data: { message, history } });
      setMsgs((m) => [...m, { role: "assistant", content: r.reply, actions: r.actions }]);
    } catch {
      setMsgs((m) => [...m, { role: "assistant", content: "সংযোগে সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন।" }]);
    } finally { inFlight.current = false; setBusy(false); }
  }

  if (!open) return (
    <button type="button" onClick={() => setOpen(true)} aria-label="নাগরিক সহকারী খুলুন"
      className="fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-medium text-primary-foreground shadow-lg hover:opacity-90">
      <MessageCircleQuestion className="h-5 w-5" /> প্রশ্ন করুন
    </button>
  );

  return (
    <div role="dialog" aria-label="নাগরিক সহকারী" className="fixed inset-x-2 bottom-2 z-50 flex max-h-[80vh] flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-2xl sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-96">
      <div className="flex items-center gap-2 bg-primary px-4 py-3 text-primary-foreground">
        <Landmark className="h-5 w-5" />
        <div className="flex-1"><p className="text-sm font-semibold">চরকেওয়ার নাগরিক সহকারী</p><p className="text-xs opacity-80">Beta · সরকারি সেবা নয়</p></div>
        <button type="button" onClick={() => setOpen(false)} aria-label="বন্ধ করুন"><X className="h-5 w-5" /></button>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-3 text-sm">
        {msgs.length === 0 && (
          <div className="space-y-2">
            <p className="text-muted-foreground">ছোটখাটো প্রশ্ন এখানে করুন। জটিল বা জবাবদিহিতার বিষয়ে আপনাকে সঠিক পাতায় পাঠানো হবে।</p>
            <div className="flex flex-wrap gap-2">{QUICK.map((q) => <button key={q} type="button" onClick={() => send(q)} className="rounded-full border px-3 py-1 text-xs hover:bg-muted">{q}</button>)}</div>
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
            <div className={m.role === "user" ? "max-w-[85%] rounded-lg bg-primary px-3 py-2 text-primary-foreground" : "max-w-[95%] whitespace-pre-wrap"}>{m.content}</div>
            {m.actions && m.actions.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">{m.actions.map((a) => <a key={a.url} href={a.url} onClick={() => setOpen(false)} className="rounded-md border border-primary px-2 py-1 text-xs text-primary hover:bg-muted">{a.label}</a>)}</div>
            )}
          </div>
        ))}
        {busy && <p className="animate-pulse text-muted-foreground">উত্তর তৈরি হচ্ছে…</p>}
        <div ref={endRef} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void send(text); }} className="flex items-end gap-2 border-t p-2">
        <textarea ref={inputRef} value={text} maxLength={MAX_MESSAGE} rows={1} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(text); } }}
          placeholder="আপনার প্রশ্ন লিখুন…" aria-label="প্রশ্ন" className="max-h-24 flex-1 resize-none rounded-md border bg-background px-3 py-2 text-sm" />
        <Button type="submit" size="icon" disabled={busy || cooling || !text.trim()} aria-label="পাঠান"><Send className="h-4 w-4" /></Button>
      </form>
      <p className="px-3 pb-2 text-[11px] text-muted-foreground">ব্যক্তিগত তথ্য (ফোন, NID) লিখবেন না। <Link to="/questions" className="underline">জটিল প্রশ্ন</Link></p>
    </div>
  );
}
