import { fetchFeed } from './feed.server';
import { processWithAi } from './ai.server';
import { relevance, normalizedUrl, safeUrl } from './rules';
import { aiBlock, collectionMessage, findDuplicate, NEWS_AI_MS, NEWS_RUN_MS, type CollectionResult } from './automation-policy';

export async function runCollection(): Promise<CollectionResult> {
  const { supabaseAdmin: db } = await import('@/integrations/supabase/client.server');
  const token = crypto.randomUUID();
  const deadline = Date.now() + NEWS_RUN_MS;
  const result: CollectionResult = { created: 0, scanned: 0, duplicates: 0, irrelevant: 0, aiDone: 0, aiFailed: 0, aiSkipped: 0, errors: [], message: '', blocked: null };
  const lock = await db.rpc('acquire_news_run', { _token: token });
  if (lock.error) throw new Error(lock.error.message);
  if (!lock.data) return { ...result, message: 'সংগ্রহ ইতিমধ্যে চলছে অথবা পাঁচ মিনিট পরে চেষ্টা করুন।' };
  try {
    const s = await db.from('news_automation').select('*').eq('id', true).single();
    if (s.error) throw s.error;
    const settings = s.data;
    result.blocked = aiBlock(settings, Boolean(process.env['GEMINI_API_KEY']));
    const sources = await db.from('news_sources').select('*').eq('enabled', true).eq('permission_confirmed', true).in('status', ['active', 'unavailable']).order('priority', { ascending: false }).limit(16);
    if (sources.error) throw sources.error;
    const previous = await db.from('news').select('id,title,source_url,source_published_at').order('created_at', { ascending: false }).limit(500);
    if (previous.error) throw previous.error;
    const max = Math.max(0, settings.daily_limit - settings.candidates_today);
    for (const source of sources.data) {
      if (result.created >= max || Date.now() + 12_000 >= deadline) break;
      try {
        if (!source.feed_url) throw new Error('যাচাইকৃত RSS/Atom লিংক নেই।');
        const items = await fetchFeed(source.feed_url);
        const website = safeUrl(source.website_url);
        for (const item of items) {
          if (result.created >= max || Date.now() >= deadline) break;
          result.scanned++;
          const host = safeUrl(item.url).hostname;
          if (host !== website.hostname && !host.endsWith('.' + website.hostname)) { result.irrelevant++; continue; }
          const score = relevance(item, settings.area_keywords);
          if (score < settings.relevance_threshold) { result.irrelevant++; continue; }
          const duplicate = findDuplicate(item, previous.data);
          let exact = false;
          try { exact = Boolean(duplicate?.source_url && normalizedUrl(duplicate.source_url) === item.url); } catch { /* Legacy URL. */ }
          if (exact) { result.duplicates++; continue; }
          const inserted = await db.rpc('insert_news_candidate', { _token: token, _item: {
            source: source.id, url: item.url, title: item.title, description: item.description, date: item.date,
            score, duplicate: duplicate?.id ?? null, sensitive: /হত্যা|মৃত্যু|অভিযোগ|ধর্ষণ|রাজনীতি|সাম্প্রদায়িক/.test(item.title),
          } });
          if (inserted.error) throw inserted.error;
          if (!inserted.data) { result.duplicates++; continue; }
          result.created++;
          if (duplicate) result.duplicates++;
          previous.data.push({ id: inserted.data, title: item.title, source_url: item.url, source_published_at: item.date });
        }
        const saved = await db.from('news_sources').update({ status: 'active', last_success_at: new Date().toISOString(), last_error: null }).eq('id', source.id);
        if (saved.error) throw saved.error;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'সংগ্রহ ব্যর্থ';
        result.errors.push(`${source.name}: ${message}`);
        const saved = await db.from('news_sources').update({ last_error: message, status: 'unavailable' }).eq('id', source.id);
        if (saved.error) throw saved.error;
      }
    }
    // Older unprocessed drafts are not stranded when today's feed has no new items.
    if (!result.blocked) {
      const queue = await db.from('news_editorial').select('news_id,original_title,original_description,original_url,news!news_editorial_news_id_fkey!inner(is_published,archived_at,workflow_state)')
        .eq('processing_state', 'unprocessed').eq('human_edited', false).is('duplicate_of', null)
        .eq('news.is_published', false).is('news.archived_at', null).in('news.workflow_state', ['draft', 'failed'])
        .order('created_at').limit(settings.daily_limit);
      if (queue.error) throw queue.error;
      for (const item of queue.data) {
        if (Date.now() + NEWS_AI_MS >= deadline) break;
        if (!item.original_title || !item.original_url) { result.aiSkipped++; continue; }
        const claimed = await db.rpc('claim_news_ai', { _token: token, _news_id: item.news_id });
        if (claimed.error) throw claimed.error;
        if (!claimed.data) { result.aiSkipped++; continue; }
        const ai = await processWithAi({ title: item.original_title, description: item.original_description, url: item.original_url });
        const completed = await db.rpc('complete_news_ai', { _token: token, _news_id: item.news_id, _payload: ai.ok ? ai.data : null, _error: ai.ok ? '' : ai.error, _pause: ai.ok ? '' : ai.pause });
        if (completed.error) throw completed.error;
        if (ai.ok && completed.data) result.aiDone++;
        else if (ai.ok) result.aiSkipped++;
        else { result.aiFailed++; result.blocked = ai.pause; break; }
      }
    }
    result.message = collectionMessage(result, sources.data.length, result.created >= max);
    const done = await db.rpc('finish_news_run', { _token: token, _result: { ...result }, _count: result.created });
    if (done.error) throw done.error;
    return result;
  } catch (error) {
    const failed = await db.rpc('finish_news_run', { _token: token, _result: { ...result, error: error instanceof Error ? error.message : 'সংগ্রহ ব্যর্থ' }, _count: result.created });
    if (failed.error) console.error('news collection result could not be saved', failed.error.message);
    throw error;
  }
}
