import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { Database } from '@/integrations/supabase/types';
import { z } from 'zod';
import type { ContentMap } from './content';

export const getPublishedContent = createServerFn({ method: 'GET' }).handler(async () => {
  const key = process.env['SUPABASE_PUBLISHABLE_KEY']!;
  const db = createClient<Database>(process.env['SUPABASE_URL']!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
      headers.set('apikey', key);
      return fetch(input, { ...init, headers, signal: AbortSignal.timeout(8000) });
    } },
  });
  const [content, settings, contact] = await Promise.all([
    db.from('website_content').select('key,published_value,source_kind,source_key').order('key').limit(1000),
    db.from('site_settings').select('key,value'),
    db.from('pages').select('blocks').eq('slug', 'contact-page-content').eq('status', 'published').maybeSingle(),
  ]);
  if (content.error || settings.error || contact.error) throw new Error('Website content unavailable');
  const values: ContentMap = {};
  for (const item of content.data ?? []) {
    let value = item.published_value;
    if (item.source_kind === 'setting') value = settings.data?.find(s => s.key === item.source_key)?.value ?? value;
    if (item.source_kind === 'contact' && Array.isArray(contact.data?.blocks)) {
      const block = contact.data.blocks.find(b => b && typeof b === 'object' && !Array.isArray(b) && b['id'] === item.source_key);
      if (block && typeof block === 'object' && !Array.isArray(block) && typeof block['text'] === 'string') value = block['text'];
    }
    values[item.key] = value;
  }
  return values;
});

export const getContentInventory = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const role = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'super_admin' });
  if (role.error || !role.data) throw new Error('শুধুমাত্র প্রধান প্রশাসক সম্পাদনা করতে পারেন।');
  const [items, drafts, revisions, settings, contact, profiles] = await Promise.all([
    context.supabase.from('website_content').select('*').order('key').limit(1000),
    context.supabase.from('website_content_drafts').select('*').limit(1000),
    context.supabase.from('website_content_revisions').select('*').order('created_at', { ascending: false }).limit(1000),
    context.supabase.from('site_settings').select('key,value,updated_at'),
    context.supabase.from('pages').select('blocks,draft_content,updated_at,updated_by').eq('slug', 'contact-page-content').maybeSingle(),
    context.supabase.from('profiles').select('id,display_name,email'),
  ]);
  if (items.error || drafts.error || revisions.error || settings.error || contact.error || profiles.error) throw new Error('কনটেন্ট লোড হয়নি।');
  return { items: items.data ?? [], drafts: drafts.data ?? [], revisions: revisions.data ?? [], settings: settings.data ?? [], contact: contact.data, profiles: profiles.data ?? [] };
});

export const saveContent = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ key: z.string().min(1).max(200), value: z.string().min(1).max(10000), publish: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc('save_website_content', { _key: data.key, _value: data.value, _publish: data.publish });
    if (error) throw new Error('কনটেন্ট সংরক্ষণ হয়নি।');
    return { ok: true };
  });
export const restoreContent = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc('restore_website_content', { _revision_id: data.id });
    if (error) throw new Error('সংস্করণ পুনরুদ্ধার হয়নি।');
    return { ok: true };
  });

export const getContentPreview = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const role = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'super_admin' });
  if (role.error || !role.data) throw new Error('Forbidden');
  const { data, error } = await context.supabase.from('website_content_drafts').select('value,website_content(key)').limit(1000);
  if (error) throw new Error('Preview unavailable');
  const values: ContentMap = {};
  for (const row of data ?? []) if (row.website_content) values[row.website_content.key] = row.value;
  return values;
});