import { z } from 'zod';
import { normalizedUrl, similarity, type FeedItem } from './rules';

export const NEWS_RUN_MS = 220_000;
export const NEWS_AI_MS = 20_000;
export const NEWS_PUBLIC_KEYS = [['news'], ['civic-public']] as const;
export const automationInput = z.object({
  provider: z.enum(['off', 'gemini_free']),
  daily_limit: z.number().int().min(1).max(10),
  relevance_threshold: z.number().int().min(0).max(100),
  area_keywords: z.array(z.string().trim().min(1).max(100)).min(1).max(30),
  free_tier_confirmed: z.boolean(),
  terms_confirmed: z.boolean(),
  resume: z.boolean().default(false),
});
export type AiSettings = { provider: string; free_tier_confirmed: boolean; terms_confirmed: boolean; paused_reason: string | null };
export function aiBlock(settings: AiSettings, hasKey: boolean): string | null {
  if (settings.provider !== 'gemini_free') return 'off';
  if (!settings.free_tier_confirmed || !settings.terms_confirmed) return 'confirmation_required';
  if (!hasKey) return 'key_missing';
  return settings.paused_reason;
}
export const pauseLabels: Record<string, string> = {
  off: 'AI বন্ধ; সংবাদ অপ্রক্রিয়াজাত খসড়া হিসেবে থাকবে।',
  confirmation_required: 'Gemini বিনামূল্যের সীমা ও ব্যবহারের শর্ত নিশ্চিত করা বাকি।',
  key_missing: 'Gemini চাবি পাওয়া যায়নি; AI খসড়া বন্ধ আছে।',
  quota: 'Gemini সীমা শেষ; পরের দিনের সংগ্রহে আবার চেষ্টা হবে।',
  access_denied: 'Gemini প্রবেশাধিকার নেই; সমস্যা সমাধানের পরে আবার চালু করুন।',
  configuration: 'Gemini সেটিংসে সমস্যা; যাচাই করে আবার চালু করুন।',
  unknown_outcome: 'AI অনুরোধের ফল নিশ্চিত নয়; স্বয়ংক্রিয়ভাবে পুনরায় পাঠানো হয়নি।',
  refusal: 'Gemini খসড়া তৈরি করতে অস্বীকৃতি জানিয়েছে; মানুষের পর্যালোচনা প্রয়োজন।',
  invalid_response: 'AI উত্তর বৈধ খসড়া নয়; মানুষের পর্যালোচনা প্রয়োজন।',
};
export function pauseLabel(reason: string | null) { return reason ? pauseLabels[reason] ?? 'AI স্থগিত; সেটিংস যাচাই করুন।' : 'Gemini AI প্রস্তুত'; }
type Previous = { id: string; title: string; source_url: string | null; source_published_at: string | null };
export function findDuplicate(item: FeedItem, previous: Previous[]) {
  return previous.find(row => {
    try { if (row.source_url && normalizedUrl(row.source_url) === item.url) return true; } catch { /* Legacy URLs do not block other headlines. */ }
    const datesMatch = !item.date || !row.source_published_at || Math.abs(Date.parse(item.date) - Date.parse(row.source_published_at)) < 259_200_000;
    return datesMatch && similarity(row.title, item.title) >= 0.72;
  });
}
export type CollectionResult = { created: number; scanned: number; duplicates: number; irrelevant: number; aiDone: number; aiFailed: number; aiSkipped: number; errors: string[]; message: string; blocked: string | null };
export function collectionMessage(result: Omit<CollectionResult, 'message'>, sourceCount: number, atLimit: boolean) {
  const parts = [sourceCount === 0 ? 'অনুমোদিত সক্রিয় ফিড নেই।' : result.created > 0 ? `${result.created}টি নতুন খসড়া সংরক্ষিত।` : atLimit ? 'আজকের খসড়ার সীমা পূর্ণ।' : 'নতুন প্রাসঙ্গিক সংবাদ পাওয়া যায়নি; একই সংবাদ আবার সংরক্ষণ করা হয়নি।'];
  if (result.aiDone) parts.push(`${result.aiDone}টি AI খসড়া পর্যালোচনার জন্য প্রস্তুত।`);
  if (result.aiFailed) parts.push(`${result.aiFailed}টি AI প্রক্রিয়া ব্যর্থ; মূল তথ্য অক্ষত আছে।`);
  if (result.blocked) parts.push(pauseLabel(result.blocked));
  if (result.errors.length) parts.push(`${result.errors.length}টি সংগ্রহ সমস্যা আছে।`);
  return parts.join(' ');
}