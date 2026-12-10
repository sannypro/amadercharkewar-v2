import { describe, expect, it } from 'vitest';
import { aiBlock, automationInput, collectionMessage, findDuplicate } from './automation-policy';
const ready = { provider: 'gemini_free', free_tier_confirmed: true, terms_confirmed: true, paused_reason: null };
const base = { created: 0, scanned: 0, duplicates: 0, irrelevant: 0, aiDone: 0, aiFailed: 0, aiSkipped: 0, errors: [], blocked: null };
describe('news automation rules', () => {
  it('requires free-tier and terms confirmation before Gemini', () => expect(aiBlock({ ...ready, terms_confirmed: false }, true)).toBe('confirmation_required'));
  it('does not use AI without the Gemini key', () => expect(aiBlock(ready, false)).toBe('key_missing'));
  it('keeps a quota pause in force', () => expect(aiBlock({ ...ready, paused_reason: 'quota' }, true)).toBe('quota'));
  it('caps daily collection at ten drafts', () => expect(automationInput.safeParse({ provider: 'off', daily_limit: 11, relevance_threshold: 50, area_keywords: ['চরকেওয়ার'], free_tier_confirmed: false, terms_confirmed: false }).success).toBe(false));
  it('treats tracking variants as the same source story', () => expect(findDuplicate({ title: 'নতুন', description: '', url: 'https://amarbikrampur.com/story', date: null }, [{ id: 'a', title: 'ভিন্ন', source_url: 'https://amarbikrampur.com/story/?utm_source=x', source_published_at: null }])?.id).toBe('a'));
  it('does not report an empty run as an AI eligibility failure', () => expect(collectionMessage(base, 1, false).normalize()).not.toContain('AI eligibility'));
});
