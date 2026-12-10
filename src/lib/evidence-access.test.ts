import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { pinEvidenceLinks, staffEvidenceLinks } from './evidence-access.server';
import { evidenceFilePath, pinEvidenceSchema, staffEvidenceSchema, uploadEvidenceSchema } from './evidence-rules';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const USER = '33333333-3333-4333-8333-333333333333';
const TRACK = 'CK-261123-A1B2C3';
type Result = { data: unknown; error: unknown };

function fixture(roles: string[] = [], complaint: string | null = A) {
  const rpc = vi.fn(async (name: string, args: Record<string, unknown>): Promise<Result> => ({
    data: name === 'has_role' ? roles.includes(String(args['_role'])) : { tracking_no: TRACK }, error: null,
  }));
  const eq = vi.fn();
  const read = vi.fn(async (): Promise<Result> => ({ data: complaint ? { id: complaint } : null, error: null }));
  const query = { select: vi.fn(), eq, is: vi.fn(), maybeSingle: read };
  query.select.mockReturnValue(query); eq.mockReturnValue(query); query.is.mockReturnValue(query);
  const from = vi.fn(() => query);
  const list = vi.fn(async (): Promise<Result> => ({ data: [{ id: 'synthetic-file', name: 'test.pdf' }], error: null }));
  const sign = vi.fn(async (): Promise<Result> => ({ data: { signedUrl: 'https://example.invalid/synthetic' }, error: null }));
  const storageFrom = vi.fn(() => ({ list, createSignedUrl: sign }));
  const client = { rpc, from, storage: { from: storageFrom } } as unknown as SupabaseClient<Database>;
  const loadAdmin = vi.fn(async () => client);
  return { client, rpc, from, eq, read, list, sign, storageFrom, loadAdmin };
}

describe('Evidence staff authorization', () => {
  it.each(['super_admin', 'editor', 'moderator', 'complaint_reviewer'])('allows existing evidence role %s for the exact readable complaint', async role => {
    const f = fixture([role]);
    expect(await staffEvidenceLinks(f.client, USER, A, f.loadAdmin)).toEqual([{ name: 'test.pdf', url: 'https://example.invalid/synthetic' }]);
    expect(f.eq).toHaveBeenCalledWith('id', A);
    expect(f.read.mock.invocationCallOrder[0]).toBeLessThan(f.loadAdmin.mock.invocationCallOrder[0] ?? 0);
    expect(f.list).toHaveBeenCalledWith(A, { limit: 50 });
    expect(f.sign).toHaveBeenCalledWith(`${A}/test.pdf`, 3600);
  });
  it.each(['content_editor', 'resident', 'representative', ''])('denies %s before any privileged import, read or signing', async role => {
    const f = fixture([role]);
    await expect(staffEvidenceLinks(f.client, USER, A, f.loadAdmin)).rejects.toThrow('অনুমতি নেই');
    expect(f.loadAdmin).not.toHaveBeenCalled(); expect(f.list).not.toHaveBeenCalled(); expect(f.sign).not.toHaveBeenCalled();
  });
  it('does not deny a reviewer who also holds the content editor role', async () => {
    const f = fixture(['content_editor', 'complaint_reviewer']);
    await staffEvidenceLinks(f.client, USER, A, f.loadAdmin);
    expect(f.sign).toHaveBeenCalledOnce();
  });
  it.each([null, B])('denies missing or substituted complaint %s', async complaint => {
    const f = fixture(['complaint_reviewer'], complaint);
    await expect(staffEvidenceLinks(f.client, USER, A, f.loadAdmin)).rejects.toThrow();
    expect(f.loadAdmin).not.toHaveBeenCalled();
  });
  it('fails closed on role check errors', async () => {
    const f = fixture(['super_admin']); f.rpc.mockResolvedValue({ data: true, error: new Error('synthetic') });
    await expect(staffEvidenceLinks(f.client, USER, A, f.loadAdmin)).rejects.toThrow();
    expect(f.loadAdmin).not.toHaveBeenCalled();
  });
  it('fails closed on session-scoped complaint read errors', async () => {
    const f = fixture(['editor']); f.read.mockResolvedValue({ data: { id: A }, error: new Error('synthetic') });
    await expect(staffEvidenceLinks(f.client, USER, A, f.loadAdmin)).rejects.toThrow();
    expect(f.loadAdmin).not.toHaveBeenCalled();
  });
  it('rejects a caller-selected storage path as complaint ID before requests', async () => {
    const f = fixture(['super_admin']);
    await expect(staffEvidenceLinks(f.client, USER, `${A}/../${B}`, f.loadAdmin)).rejects.toThrow();
    expect(f.rpc).not.toHaveBeenCalled(); expect(f.loadAdmin).not.toHaveBeenCalled();
  });
});

describe('PIN-bound evidence and storage', () => {
  it('normalizes tracking and resolves its exact folder only after verification', async () => {
    const f = fixture();
    await pinEvidenceLinks(f.client, ` ${TRACK.toLowerCase()} `, '1234');
    expect(f.rpc).toHaveBeenCalledWith('track_complaint', { _tracking_no: TRACK, _pin: '1234' });
    expect(f.eq).toHaveBeenCalledWith('tracking_no', TRACK);
    expect(f.sign).toHaveBeenCalledWith(`${A}/test.pdf`, 3600);
  });
  it('wrong PIN verification cannot reveal file metadata or links', async () => {
    const f = fixture(); f.rpc.mockResolvedValue({ data: null, error: null });
    await expect(pinEvidenceLinks(f.client, TRACK, '9999')).rejects.toThrow();
    expect(f.from).not.toHaveBeenCalled(); expect(f.list).not.toHaveBeenCalled(); expect(f.sign).not.toHaveBeenCalled();
  });
  it('cannot continue on PIN service errors', async () => {
    const f = fixture(); f.rpc.mockResolvedValue({ data: {}, error: new Error('synthetic') });
    await expect(pinEvidenceLinks(f.client, TRACK, '1234')).rejects.toThrow();
    expect(f.list).not.toHaveBeenCalled();
  });
  it('an absent PIN is rejected before backend requests', async () => {
    const f = fixture();
    await expect(pinEvidenceLinks(f.client, TRACK, '')).rejects.toThrow();
    expect(f.rpc).not.toHaveBeenCalled();
  });
  it('empty authorized folders return no links', async () => {
    const f = fixture(['editor']); f.list.mockResolvedValue({ data: [], error: null });
    expect(await staffEvidenceLinks(f.client, USER, A, f.loadAdmin)).toEqual([]);
    expect(f.sign).not.toHaveBeenCalled();
  });
  it('storage failure is not reported as an empty folder', async () => {
    const f = fixture(['editor']); f.list.mockResolvedValue({ data: null, error: new Error('synthetic') });
    await expect(staffEvidenceLinks(f.client, USER, A, f.loadAdmin)).rejects.toThrow('প্রমাণ লোড হয়নি');
    expect(f.sign).not.toHaveBeenCalled();
  });
  it('skips folder placeholders', async () => {
    const f = fixture(['editor']); f.list.mockResolvedValue({ data: [{ id: null, name: 'nested' }], error: null });
    expect(await staffEvidenceLinks(f.client, USER, A, f.loadAdmin)).toEqual([]);
    expect(f.sign).not.toHaveBeenCalled();
  });
  it('signing errors do not return partial links', async () => {
    const f = fixture(['editor']); f.sign.mockResolvedValue({ data: null, error: new Error('synthetic') });
    await expect(staffEvidenceLinks(f.client, USER, A, f.loadAdmin)).rejects.toThrow();
  });
  it('never signs substituted nested file entries', async () => {
    const f = fixture(['editor']); f.list.mockResolvedValue({ data: [{ id: 'synthetic', name: `../${B}/secret.pdf` }], error: null });
    await expect(staffEvidenceLinks(f.client, USER, A, f.loadAdmin)).rejects.toThrow();
    expect(f.sign).not.toHaveBeenCalled();
  });
  it.each(['..', '.', '../file.pdf', 'a/b.pdf', 'a\\b.pdf', '\0file', ''])('rejects unsafe basename %j', name => {
    expect(() => evidenceFilePath(A, name)).toThrow();
  });
});

describe('Evidence input limits', () => {
  it('accepts 4–8 digit PINs and rejects shorter or longer values', () => {
    expect(pinEvidenceSchema.parse({ trackingNo: TRACK, pin: '1234' }).pin).toBe('1234');
    expect(pinEvidenceSchema.parse({ trackingNo: TRACK, pin: '12345678' }).pin).toBe('12345678');
    expect(pinEvidenceSchema.safeParse({ trackingNo: TRACK, pin: '123' }).success).toBe(false);
    expect(pinEvidenceSchema.safeParse({ trackingNo: TRACK, pin: '123456789' }).success).toBe(false);
  });
  it('rejects caller-supplied extra storage paths', () => {
    expect(staffEvidenceSchema.safeParse({ complaintId: A, path: `${B}/test.pdf` }).success).toBe(false);
  });
  it('rejects unsupported MIME input', () => {
    expect(uploadEvidenceSchema.safeParse({ trackingNo: TRACK, pin: '1234', fileName: 'test.html', contentType: 'text/html', base64: '' }).success).toBe(false);
  });
});