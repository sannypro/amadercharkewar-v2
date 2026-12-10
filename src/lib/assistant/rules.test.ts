import { describe, it, expect } from 'vitest';
import { sanitizeReply, allowRequest, trimHistory } from './rules';
describe('citizen assistant rules', () => {
  it('drops links outside the site allowlist', () => {
    const r = sanitizeReply({ reply: 'ok', action_buttons: [{ url: 'https://evil.example', label: 'x' }, { url: '/track', label: 'y' }] });
    expect(r.actions).toEqual([{ url: '/track', label: 'অভিযোগ ট্র্যাক করুন' }]);
  });
  it('allows five messages per minute then blocks the sixth', () => {
    const s: number[] = [];
    for (let i = 0; i < 5; i++) expect(allowRequest(s, 1000 + i)).toBe(true);
    expect(allowRequest(s, 2000)).toBe(false);
    expect(allowRequest(s, 61_001)).toBe(true);
  });
  it('keeps only the last six turns', () => {
    const h = Array.from({ length: 10 }, (_, i) => ({ role: 'user' as const, content: String(i) }));
    expect(trimHistory(h).map((t) => t.content)).toEqual(['4', '5', '6', '7', '8', '9']);
  });
});
