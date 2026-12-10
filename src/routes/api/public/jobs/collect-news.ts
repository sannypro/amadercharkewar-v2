import { createFileRoute } from '@tanstack/react-router';
import { authenticateCronRequest } from '@/integrations/supabase/cron-auth';
export const Route = createFileRoute('/api/public/jobs/collect-news')({
  server: { handlers: { POST: async ({ request }) => {
    const authFailure = await authenticateCronRequest(request);
    if (authFailure) return authFailure;
    try { const { runCollection } = await import('@/lib/news/collection.server'); const r = await runCollection(); return Response.json({ success: true, ...r }); }
    catch (e) { console.error('news collection failed', e); return Response.json({ success: false }, { status: 500 }); }
  } } },
});
