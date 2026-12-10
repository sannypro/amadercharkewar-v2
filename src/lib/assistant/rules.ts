// Pure, browser-safe rules for the citizen assistant (tested).
export const ALLOWED_LINKS: Record<string, string> = {
  '/complaints/new': 'অভিযোগ দাখিল করুন', '/track': 'অভিযোগ ট্র্যাক করুন', '/questions': 'জনপ্রতিনিধিকে প্রশ্ন করুন',
  '/services': 'নাগরিক সেবা', '/budget': 'বাজেট ও আর্থিক হিসাব', '/projects': 'উন্নয়ন প্রকল্প', '/notices': 'নোটিশ বোর্ড',
  '/villages': 'গ্রাম তালিকা', '/wards': 'ওয়ার্ড তালিকা', '/emergency': 'জরুরি যোগাযোগ', '/about': 'আমাদের সম্পর্কে',
  '/contact': 'যোগাযোগ', '/news': 'সংবাদ', '/representatives': 'জনপ্রতিনিধি', '/documents': 'দলিল ও নথি',
};
export const MAX_MESSAGE = 500;
export const HISTORY_TURNS = 6;
export const RATE_LIMIT = { max: 5, windowMs: 60_000 };
export type ChatTurn = { role: 'user' | 'assistant'; content: string };
export type AssistantReply = { reply: string; actions: { label: string; url: string }[] };

export function sanitizeReply(raw: unknown): AssistantReply {
  const o = (raw && typeof raw === 'object' ? raw : {}) as { reply?: unknown; action_buttons?: unknown };
  const reply = typeof o.reply === 'string' && o.reply.trim() ? o.reply.trim().slice(0, 1200) : FALLBACK.reply;
  const list = Array.isArray(o.action_buttons) ? o.action_buttons : [];
  const seen = new Set<string>();
  const actions = list.flatMap((b) => {
    const url = b && typeof b === 'object' && typeof (b as { url?: unknown }).url === 'string' ? (b as { url: string }).url : '';
    if (!ALLOWED_LINKS[url] || seen.has(url)) return [];
    seen.add(url);
    return [{ url, label: ALLOWED_LINKS[url]! }];
  }).slice(0, 3);
  return { reply, actions };
}
export const FALLBACK: AssistantReply = {
  reply: 'দুঃখিত, এই মুহূর্তে উত্তর দিতে পারছি না। আপনার প্রশ্নটি জনপ্রতিনিধিকে সরাসরি জিজ্ঞেস করতে পারেন।',
  actions: [{ url: '/questions', label: ALLOWED_LINKS['/questions']! }],
};
export function trimHistory(h: ChatTurn[]): ChatTurn[] {
  return h.filter((t) => (t.role === 'user' || t.role === 'assistant') && typeof t.content === 'string')
    .slice(-HISTORY_TURNS).map((t) => ({ role: t.role, content: t.content.slice(0, MAX_MESSAGE) }));
}
// Sliding-window limiter; returns true when allowed.
export function allowRequest(stamps: number[], now: number, limit = RATE_LIMIT): boolean {
  while (stamps.length && now - stamps[0]! >= limit.windowMs) stamps.shift();
  if (stamps.length >= limit.max) return false;
  stamps.push(now);
  return true;
}
