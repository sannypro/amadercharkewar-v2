import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { complaintIdSchema, evidenceFilePath, pinEvidenceSchema } from './evidence-rules';

type Client = SupabaseClient<Database>;
type EvidenceLink = { name: string; url: string };
const EVIDENCE_ROLES = ['super_admin', 'editor', 'moderator', 'complaint_reviewer'] as const;

export async function authorizeStaffEvidence(db: Client, userId: string, complaintId: string) {
  complaintIdSchema.parse(complaintId);
  complaintIdSchema.parse(userId);
  const roles = await Promise.all(EVIDENCE_ROLES.map(role => db.rpc('has_role', { _user_id: userId, _role: role })));
  if (roles.some(result => result.error) || !roles.some(result => result.data === true)) {
    throw new Error('অনুমতি নেই।');
  }
  // Session-scoped SELECT must succeed for this exact, existing complaint.
  const { data, error } = await db.from('complaints').select('id').eq('id', complaintId).is('deleted_at', null).maybeSingle();
  if (error || !data || data.id !== complaintId) throw new Error('অনুমতি নেই।');
  return data.id;
}

export async function authorizePinEvidence(db: Client, trackingNo: string, pin: string) {
  const input = pinEvidenceSchema.parse({ trackingNo, pin });
  const { data: tracked, error: trackError } = await db.rpc('track_complaint', { _tracking_no: input.trackingNo, _pin: input.pin });
  if (trackError || !tracked) throw new Error('ট্র্যাকিং নম্বর বা পিন সঠিক নয়।');
  const { data, error } = await db.from('complaints').select('id').eq('tracking_no', input.trackingNo).is('deleted_at', null).maybeSingle();
  if (error || !data) throw new Error('অভিযোগ পাওয়া যায়নি।');
  return complaintIdSchema.parse(data.id);
}

export async function listAuthorizedEvidence(db: Client, complaintId: string): Promise<EvidenceLink[]> {
  complaintIdSchema.parse(complaintId);
  const { data: files, error } = await db.storage.from('complaint-evidence').list(complaintId, { limit: 50 });
  if (error || !files) throw new Error('প্রমাণ লোড হয়নি। আবার চেষ্টা করুন।');
  const out: EvidenceLink[] = [];
  for (const file of files) {
    // Skip folder placeholders; only files actually returned in the authorized folder are signable.
    if (!file.id) continue;
    const path = evidenceFilePath(complaintId, file.name);
    const { data: signed, error: signError } = await db.storage.from('complaint-evidence').createSignedUrl(path, 3600);
    if (signError || !signed?.signedUrl) throw new Error('প্রমাণ লোড হয়নি। আবার চেষ্টা করুন।');
    out.push({ name: file.name, url: signed.signedUrl });
  }
  return out;
}

/** Authorization completes before the privileged client is even loaded. */
export async function staffEvidenceLinks(db: Client, userId: string, complaintId: string, loadAdmin: () => Promise<Client>) {
  const authorizedId = await authorizeStaffEvidence(db, userId, complaintId);
  return listAuthorizedEvidence(await loadAdmin(), authorizedId);
}

export async function pinEvidenceLinks(db: Client, trackingNo: string, pin: string) {
  return listAuthorizedEvidence(db, await authorizePinEvidence(db, trackingNo, pin));
}