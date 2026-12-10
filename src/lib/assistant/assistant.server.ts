// Server-only citizen assistant. Answers only from site facts loaded here; never stores messages.
import { generateResponse, GatewayError } from '@lovable.dev/ai-gateway';
import { getRequestHeader } from '@tanstack/react-start/server';
import { ALLOWED_LINKS, allowRequest, sanitizeReply, trimHistory, FALLBACK, type ChatTurn, type AssistantReply } from './rules';

const buckets = new Map<string, number[]>();

async function loadFacts(): Promise<string> {
  const url = process.env['SUPABASE_URL']!, key = process.env['SUPABASE_PUBLISHABLE_KEY']!;
  const get = async (path: string) => {
    const r = await fetch(`${url}/rest/v1/${path}`, { headers: { apikey: key }, signal: AbortSignal.timeout(6000) });
    return r.ok ? ((await r.json()) as Record<string, unknown>[]) : [];
  };
  const [wards, villages] = await Promise.all([get('wards?select=id,number&order=number'), get('villages?select=name_bn,ward_id&order=name_bn&limit=200')]);
  const wn = new Map(wards.map((w) => [w['id'], w['number']]));
  const list = villages.map((v) => `${v['name_bn']} (ওয়ার্ড ${wn.get(v['ward_id']) ?? '?'})`).join(', ');
  return `মোট ওয়ার্ড: ${wards.length}। গ্রাম ও ওয়ার্ড: ${list || 'তথ্য পাওয়া যায়নি'}`;
}

function systemPrompt(facts: string) {
  const links = Object.entries(ALLOWED_LINKS).map(([u, l]) => `${u} = ${l}`).join('\n');
  return `তুমি "আমাদের চরকেওয়ার" প্ল্যাটফর্মের নাগরিক সহকারী। মুন্সীগঞ্জ সদরের চরকেওয়ার ইউনিয়নের নাগরিকদের সহজ বাংলায় সাহায্য করো।
নিয়ম:
১. এটি স্বাধীন নাগরিক উদ্যোগ, সরকারি ওয়েবসাইট নয়।
২. নাম, ফি, পরিসংখ্যান, তারিখ, ফোন নম্বর বানানো সম্পূর্ণ নিষিদ্ধ। নিচের যাচাইকৃত তথ্যে না থাকলে বলো "এই তথ্য আমার কাছে নিশ্চিত নেই" এবং প্রাসঙ্গিক পাতা বা ইউনিয়ন পরিষদে খোঁজ নিতে বলো।
৩. দুটি ফুলতলা গ্রাম আছে — ৭ ও ৯ নং ওয়ার্ডে; এদের কখনো এক করবে না।
৪. রাজনৈতিক মতামত দেবে না। অনিয়ম, বাজেট বিতর্ক, জনপ্রতিনিধির আচরণ বা দীর্ঘদিনের সমস্যার মতো জটিল/জবাবদিহিতামূলক প্রশ্নে নিজে বিচার বা উত্তর দেবে না; বলবে এটি জবাবদিহিতার বিষয় এবং /questions বা /complaints/new দেখাবে।
৫. উত্তর সর্বোচ্চ ৪ বাক্য। ব্যক্তিগত তথ্য (ফোন, NID) চাইবে না।
৬. শুধু JSON দাও: {"reply":"...","action_buttons":[{"label":"...","url":"/..."}]} — url শুধু এই তালিকা থেকে:
${links}

যাচাইকৃত তথ্য:
${facts}`;
}

export async function answerCitizen(message: string, history: ChatTurn[]): Promise<AssistantReply & { limited?: boolean }> {
  const ip = getRequestHeader('cf-connecting-ip') ?? getRequestHeader('x-forwarded-for')?.split(',')[0]?.trim() ?? 'anon';
  const stamps = buckets.get(ip) ?? [];
  if (!allowRequest(stamps, Date.now())) return { reply: 'অনেক দ্রুত প্রশ্ন পাঠানো হয়েছে। এক মিনিট পর আবার চেষ্টা করুন।', actions: [], limited: true };
  buckets.set(ip, stamps);
  if (buckets.size > 5000) buckets.clear();

  const facts = await loadFacts().catch(() => 'তথ্য লোড হয়নি');
  const sys = systemPrompt(facts);
  const turns = [...trimHistory(history), { role: 'user' as const, content: message }];
  let text = '';
  const gk = process.env['GEMINI_API_KEY'];
  if (gk) {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent', {
      method: 'POST', signal: AbortSignal.timeout(20000),
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': gk },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: sys }] },
        contents: turns.map((t) => ({ role: t.role === 'assistant' ? 'model' : 'user', parts: [{ text: t.content }] })),
        generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
      }),
    });
    if (r.ok) { const j = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] }; text = j.candidates?.[0]?.content?.parts?.[0]?.text ?? ''; }
    else await r.body?.cancel();
  }
  if (!text) {
    try {
      const r = await generateResponse({ model: 'openai/gpt-6.1-terra', instructions: sys, input: turns.map((t) => ({ role: t.role, content: t.content })) });
      for (const o of r.output ?? []) if (o.type === 'message') for (const c of o.content) if (c.type === 'output_text') text += c.text;
    } catch (e) { console.error('assistant gateway', e instanceof GatewayError ? e.code : e); return FALLBACK; }
  }
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return FALLBACK;
  try { return sanitizeReply(JSON.parse(m[0])); } catch { return FALLBACK; }
}
