import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { pinEvidenceSchema, staffEvidenceSchema, uploadEvidenceSchema, evidenceFilePath } from './evidence-rules';

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

async function verifyAndGetComplaintId(trackingNo: string, pin: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { authorizePinEvidence } = await import('./evidence-access.server');
  const complaintId = await authorizePinEvidence(supabaseAdmin, trackingNo, pin);
  return { supabaseAdmin, complaintId };
}

export const uploadEvidence = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => uploadEvidenceSchema.parse(input))
  .handler(async ({ data }) => {
    if (!ALLOWED.includes(data.contentType)) throw new Error("শুধু ছবি (JPG/PNG/WebP) বা PDF আপলোড করা যাবে।");
    if (typeof data.base64 !== "string" || data.base64.length > Math.ceil(MAX_BYTES * 4 / 3) + 4) throw new Error("ফাইল সর্বোচ্চ ১০MB হতে পারবে।");
    const bytes = Buffer.from(data.base64, "base64");
    const header = bytes.subarray(0, 12);
    const valid = data.contentType === "application/pdf" ? header.toString().startsWith("%PDF-") : data.contentType === "image/png" ? header.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) : data.contentType === "image/jpeg" ? header[0] === 255 && header[1] === 216 : header.toString("ascii",0,4) === "RIFF" && header.toString("ascii",8,12) === "WEBP";
    if (!valid) throw new Error("ফাইলের ধরন সঠিক নয়।");
    if (bytes.byteLength > MAX_BYTES) throw new Error("ফাইল সর্বোচ্চ ১০MB হতে পারবে।");
    const { supabaseAdmin, complaintId } = await verifyAndGetComplaintId(data.trackingNo, data.pin);
    const { data: existing, error: listError } = await supabaseAdmin.storage.from("complaint-evidence").list(complaintId, { limit: 6 });
    if (listError || (existing?.length ?? 0) >= 5) throw new Error("সর্বোচ্চ পাঁচটি ফাইল যুক্ত করা যাবে।");
    const safe = data.fileName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
    const path = evidenceFilePath(complaintId, `${Date.now()}-${safe}`);
    const { error } = await supabaseAdmin.storage.from("complaint-evidence").upload(path, bytes, { contentType: data.contentType });
    if (error) throw new Error("আপলোড ব্যর্থ হয়েছে।");
    return { ok: true, path };
  });

export const listEvidence = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => pinEvidenceSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { pinEvidenceLinks } = await import('./evidence-access.server');
    return pinEvidenceLinks(supabaseAdmin, data.trackingNo, data.pin);
  });

export const listEvidenceStaff = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => staffEvidenceSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { staffEvidenceLinks } = await import('./evidence-access.server');
    return staffEvidenceLinks(context.supabase, context.userId, data.complaintId, async () => {
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
      return supabaseAdmin;
    });
  });
