import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { MAX_MESSAGE, FALLBACK, type AssistantReply } from './rules';

const input = z.object({
  message: z.string().trim().min(1).max(MAX_MESSAGE),
  history: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(2000) })).max(20),
});

export const askAssistant = createServerFn({ method: 'POST' })
  .inputValidator((v: unknown) => input.parse(v))
  .handler(async ({ data }): Promise<AssistantReply & { limited?: boolean }> => {
    const { answerCitizen } = await import('./assistant.server');
    try { return await answerCitizen(data.message, data.history); }
    catch (e) { console.error('assistant failed', e); return FALLBACK; }
  });
