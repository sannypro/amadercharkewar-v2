import { describe, expect, it } from 'vitest';
import { canSendAssistant, guardedInput, issueFormToken, validFormTiming, validHoneypot, verifyFormToken, withinHourlyLimit } from './citizen-form-policy';

describe('citizen spam rules', () => {
  it('rejects populated hidden fields without blocking an empty field', () => {
    expect(validHoneypot('')).toBe(true);
    expect(validHoneypot('https://spam.example')).toBe(false);
    expect(validHoneypot(' ')).toBe(false);
  });
  it('allows five complaints per rolling hour, rejecting the sixth', () => {
    expect(withinHourlyLimit([1, 2, 3, 4], 100, 'complaint')).toBe(true);
    expect(withinHourlyLimit([1, 2, 3, 4, 5], 100, 'complaint')).toBe(false);
    expect(withinHourlyLimit([1, 2, 3, 4, 5], 3_600_005, 'complaint')).toBe(true);
  });
  it('allows ten questions per hour, rejecting the eleventh', () => {
    expect(withinHourlyLimit(Array.from({ length: 9 }, (_, i) => i), 100, 'question')).toBe(true);
    expect(withinHourlyLimit(Array.from({ length: 10 }, (_, i) => i), 100, 'question')).toBe(false);
  });
  it('rejects forms completed under two seconds and future timestamps', () => {
    expect(validFormTiming(1999)).toBe(false);
    expect(validFormTiming(2000)).toBe(true);
    expect(validFormTiming(-1)).toBe(false);
  });
  it('uses a server-signed form-specific timestamp, rejecting tampering', async () => {
    const token = await issueFormToken('test-only-signing-key', 'question', 1000);
    expect(await verifyFormToken('test-only-signing-key', 'question', token, 2999)).toBeNull();
    expect(await verifyFormToken('test-only-signing-key', 'question', token, 3000)).toBe(2000);
    expect(await verifyFormToken('test-only-signing-key', 'complaint', token, 3000)).toBeNull();
    expect(await verifyFormToken('test-only-signing-key', 'question', token.replace(':1000:', ':0:'), 3000)).toBeNull();
    expect(await verifyFormToken('test-only-signing-key', 'question', token, 86_401_001)).toBeNull();
  });
  it('requires a three-second assistant cooldown', () => {
    expect(canSendAssistant(null, 0)).toBe(true);
    expect(canSendAssistant(1000, 3999)).toBe(false);
    expect(canSendAssistant(1000, 4000)).toBe(true);
  });
  it('rejects excessive question payloads and strips client identity', () => {
    expect(guardedInput.safeParse({ form: 'question', token: '', honeypot: '', payload: { question: 'a'.repeat(1001), name: '' } }).success).toBe(false);
    const parsed = guardedInput.parse({ form: 'question', token: '', honeypot: '', payload: { question: 'Valid question text', name: '' }, userId: 'forged' });
    expect('userId' in parsed).toBe(false);
  });
});