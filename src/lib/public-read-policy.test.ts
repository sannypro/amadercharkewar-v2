import { describe, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import { createSubmissionLock, publicReadOptions, publicReadSignal } from './public-read-policy';

describe('public read reliability', () => {
  it('bounds failed reads and does not confuse failure with an empty result', async () => {
    const client = new QueryClient();
    const read = vi.fn().mockRejectedValue(new Error('offline'));
    await expect(client.fetchQuery({ ...publicReadOptions, retryDelay: 0, queryKey: ['failure'], queryFn: read })).rejects.toThrow('offline');
    expect(read).toHaveBeenCalledTimes(2);
    expect(client.getQueryState(['failure'])?.status).toBe('error');
    expect(client.getQueryData(['failure'])).toBeUndefined();
    await expect(client.fetchQuery({ ...publicReadOptions, queryKey: ['empty'], queryFn: async () => [] })).resolves.toEqual([]);
    expect(client.getQueryState(['empty'])?.status).toBe('success');
    client.clear();
  });

  it('reuses a fresh public result and reads new content after invalidation', async () => {
    const client = new QueryClient();
    let version = 1;
    const read = vi.fn(async () => version);
    const options = { ...publicReadOptions, queryKey: ['published'], queryFn: read };
    expect(await client.fetchQuery(options)).toBe(1);
    version = 2;
    expect(await client.fetchQuery(options)).toBe(1);
    expect(read).toHaveBeenCalledTimes(1);
    await client.invalidateQueries({ queryKey: ['published'] });
    expect(await client.fetchQuery(options)).toBe(2);
    client.clear();
  });

  it('cancels a public read when navigation cancels it', () => {
    const controller = new AbortController();
    const signal = publicReadSignal(controller.signal);
    expect(signal.aborted).toBe(false);
    controller.abort();
    expect(signal.aborted).toBe(true);
  });

  it('gives a stalled read an eight-second timeout signal', () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    publicReadSignal(new AbortController().signal);
    expect(timeout).toHaveBeenCalledWith(8000);
    timeout.mockRestore();
  });

  it('blocks simultaneous complaint submissions and releases only for an explicit retry', () => {
    const lock = createSubmissionLock();
    expect(lock.acquire()).toBe(true);
    expect(lock.acquire()).toBe(false);
    lock.release();
    expect(lock.acquire()).toBe(true);
    expect(lock.acquire()).toBe(false);
  });
});