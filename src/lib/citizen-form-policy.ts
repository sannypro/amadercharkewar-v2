import { z } from 'zod';

export const FORM_MIN_MS = 2_000;
export const FORM_MAX_MS = 86_400_000;
export const FORM_LIMITS = { complaint: 5, question: 10 } as const;
export const ASSISTANT_COOLDOWN_MS = 3_000;
export const formKind = z.enum(['complaint', 'question']);
export type FormKind = z.infer<typeof formKind>;
export const complaintPayload = z.object({
  title: z.string().trim().min(5).max(200),
  description: z.string().trim().min(20).max(5000),
  category: z.string().max(60), village: z.string().uuid(),
  location: z.string().max(300), wantsPublic: z.boolean(), anonymous: z.boolean(),
  name: z.string().max(100), phone: z.string().max(20),
  pin: z.string().regex(/^[0-9]{4,8}$/),
  email: z.union([z.literal(''), z.string().email().max(200)]),
});
export const questionPayload = z.object({ question: z.string().trim().min(10).max(1000), name: z.string().max(80) });
export const guardedInput = z.discriminatedUnion('form', [
  z.object({ form: z.literal('complaint'), token: z.string().max(500), honeypot: z.string().max(500), payload: complaintPayload }),
  z.object({ form: z.literal('question'), token: z.string().max(500), honeypot: z.string().max(500), payload: questionPayload }),
]);

export function validFormTiming(elapsed: number): boolean {
  return Number.isFinite(elapsed) && elapsed >= FORM_MIN_MS && elapsed <= FORM_MAX_MS;
}
export function validHoneypot(value: string): boolean { return value === ''; }
export function withinHourlyLimit(stamps: number[], now: number, form: FormKind): boolean {
  return stamps.filter((stamp) => stamp > now - 3_600_000).length < FORM_LIMITS[form];
}
export function canSendAssistant(lastSent: number | null, now: number): boolean {
  return lastSent === null || now - lastSent >= ASSISTANT_COOLDOWN_MS;
}

export async function signValue(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const bytes = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
export async function issueFormToken(secret: string, form: FormKind, now: number): Promise<string> {
  const value = `${form}:${now}:${crypto.randomUUID()}`;
  return `${value}:${await signValue(secret, value)}`;
}
export async function verifyFormToken(secret: string, form: FormKind, token: string, now: number): Promise<number | null> {
  const parts = token.split(':');
  const [kind, timestamp, nonce, signature] = parts;
  if (parts.length !== 4 || kind !== form || !timestamp || !nonce || !signature || !/^[a-f0-9]{64}$/.test(signature)) return null;
  const issuedAt = Number(timestamp);
  if (!Number.isSafeInteger(issuedAt) || !validFormTiming(now - issuedAt)) return null;
  const expected = await signValue(secret, `${kind}:${timestamp}:${nonce}`);
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  return difference === 0 ? now - issuedAt : null;
}