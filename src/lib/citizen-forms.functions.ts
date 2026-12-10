import { createServerFn } from '@tanstack/react-start';
import { formKind, guardedInput, issueFormToken, signValue, validHoneypot, verifyFormToken } from './citizen-form-policy';

export const beginCitizenForm = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => formKind.parse(input))
  .handler(async ({ data }) => {
    const secret = process.env['CITIZEN_FORM_SECRET'];
    if (!secret) throw new Error('সাময়িক সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    return issueFormToken(secret, data, Date.now());
  });

export const submitCitizenForm = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => guardedInput.parse(input))
  .handler(async ({ data }) => {
    const { getRequestHeader, setResponseHeader } = await import('@tanstack/react-start/server');
    setResponseHeader('Cache-Control', 'no-store');
    const secret = process.env['CITIZEN_FORM_SECRET'];
    if (!secret) return { ok: false as const, message: 'সাময়িক সমস্যা হয়েছে। আবার চেষ্টা করুন।' };
    const elapsed = await verifyFormToken(secret, data.form, data.token, Date.now());
    if (!validHoneypot(data.honeypot) || elapsed === null) return { ok: false as const, message: 'ফর্মটি আবার খুলে একটু অপেক্ষা করে চেষ্টা করুন।' };
    // The caller cannot supply an identity or a connection key in the payload.
    let userId: string | null = null;
    const authorization = getRequestHeader('authorization');
    if (authorization) {
      const url = process.env['SUPABASE_URL'];
      const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
      if (!url || !key) return { ok: false as const, message: 'সাময়িক সমস্যা হয়েছে। আবার চেষ্টা করুন।' };
      try {
        const response = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, Authorization: authorization }, signal: AbortSignal.timeout(8000) });
        const user: unknown = response.ok ? await response.json() : null;
        if (!user || typeof user !== 'object' || !('id' in user) || typeof user.id !== 'string') return { ok: false as const, message: 'আবার সাইন ইন করে চেষ্টা করুন।' };
        userId = user.id;
      } catch { return { ok: false as const, message: 'সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।' }; }
    }
    // Only the hosting edge's client address is trusted. Unknown addresses share a cautious guest quota.
    const connection = getRequestHeader('cf-connecting-ip') ?? 'unknown-connection';
    const clientKey = await signValue(secret, userId ? `user:${userId}` : `connection:${connection}`);
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    try {
      const { data: result, error } = await supabaseAdmin.rpc('submit_guarded_citizen_form', {
        _form: data.form, _payload: data.payload, _client_key: clientKey, ...(userId ? { _user_id: userId } : {}),
        _honeypot: data.honeypot, _elapsed_ms: Math.floor(elapsed),
      }).retry(false);
      if (error) return { ok: false as const, message: error.message.includes('hourly rate')
        ? (data.form === 'complaint' ? 'এক ঘণ্টায় সর্বোচ্চ ৫টি অভিযোগ জমা দেওয়া যাবে। পরে চেষ্টা করুন।' : 'এক ঘণ্টায় সর্বোচ্চ ১০টি প্রশ্ন জমা দেওয়া যাবে। পরে চেষ্টা করুন।')
        : 'জমা দেওয়া যায়নি। তথ্য যাচাই করে আবার চেষ্টা করুন।' };
      return { ok: true as const, result: result ?? '' };
    } catch { return { ok: false as const, message: 'সংযোগে সমস্যা হয়েছে। জমা হয়েছে কি না যাচাই করুন; নিজে থেকে আবার জমা দেওয়া হবে না।' }; }
  });