import { describe, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import { notificationOptions } from './notification-policy';
import { civicReadSchema, civicTables, publicColumns } from './phase5/public-data-policy';
import { normalizeSearch, searchPage } from './phase5/search-query';

describe('Stage 3 query policy', () => {
  it('lets only the bell poll notifications every 30 seconds, never in a hidden tab', () => {
    const read = async () => ({ items: [], unread: 0 });
    expect(notificationOptions('u1', read, true).refetchInterval).toBe(30_000);
    expect(notificationOptions('u1', read, false).refetchInterval).toBe(false);
    expect(notificationOptions('u1', read, true).refetchIntervalInBackground).toBe(false);
  });

  it('shares one notification read between bell, panel and dashboard for the same user', async () => {
    const client = new QueryClient();
    const read = vi.fn(async () => ({ items: [], unread: 3 }));
    await Promise.all([client.fetchQuery(notificationOptions('u1', read, true)), client.fetchQuery(notificationOptions('u1', read, false))]);
    expect(read).toHaveBeenCalledTimes(1);
    expect(notificationOptions('u1', read).queryKey).not.toEqual(notificationOptions('u2', read).queryKey);
    client.clear();
  });

  it('requires a record id for public detail pages', () => {
    expect(civicReadSchema.safeParse({ scope: 'project' }).success).toBe(false);
    expect(civicReadSchema.safeParse({ scope: 'projects' }).success).toBe(true);
  });

  it('keeps finance totals complete while not loading unrelated civic tables', () => {
    expect(civicTables.finance).toEqual(['finance']);
    for (const column of ['amount', 'is_published', 'verification_status', 'workflow_state', 'scope_key']) expect(publicColumns.finance).toContain(column);
  });

  it('matches Bengali search text consistently and clamps page numbers to page one', () => {
    expect(normalizeSearch('  ফুলতলা  ')).toBe('ফুলতলা'.normalize('NFC'));
    expect(searchPage('0')).toBe(1);
    expect(searchPage('abc')).toBe(1);
    expect(searchPage('3.7')).toBe(3);
  });
});
