import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const permanentlyDeleteComplaint = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { complaintId: string; reason: string }) => input)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    const { data: isSuper } = await supabase.rpc("has_role", { _user_id: userId, _role: "super_admin" });
    if (!isSuper) throw new Error("শুধুমাত্র প্রধান প্রশাসক স্থায়ীভাবে মুছতে পারেন।");
    if (data.reason.trim().length < 10) throw new Error("মুছে ফেলার কারণ অন্তত ১০ অক্ষরের হতে হবে।");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: c } = await supabaseAdmin.from("complaints").select("id, tracking_no").eq("id", data.complaintId).single();
    if (!c) throw new Error("অভিযোগ পাওয়া যায়নি।");

    // Remove private evidence files (best effort: missing folder/bucket must not block deletion)
    try {
      for (let i = 0; i < 50; i++) {
        const { data: files, error: listError } = await supabaseAdmin.storage.from("complaint-evidence").list(c.id, { limit: 100 });
        if (listError || !files?.length) break;
        const { error: removeError } = await supabaseAdmin.storage.from("complaint-evidence").remove(files.map(f=>`${c.id}/${f.name}`));
        if (removeError) { console.error("evidence cleanup failed", removeError.message); break; }
      }
    } catch (e) { console.error("evidence cleanup failed", e); }
    // Remove related rows (messages/notes/reviews/feedback cascade via FK)
    await supabaseAdmin.from("complaint_private").delete().eq("complaint_id", c.id);
    await supabaseAdmin.from("complaint_updates").delete().eq("complaint_id", c.id);
    await supabaseAdmin.from("complaint_read_receipts").delete().eq("complaint_id", c.id);
    const { error } = await supabaseAdmin.from("complaints").delete().eq("id", c.id);
    if (error) throw new Error(`মুছে ফেলা যায়নি: ${error.message}`);

    // Non-identifying audit record
    await supabaseAdmin.from("audit_logs").insert({
      actor_id: userId, action: "PERMANENT_DELETE", table_name: "complaints", record_id: c.id,
      details: { tracking_no: c.tracking_no, reason: data.reason.trim() },
    });
    return { ok: true };
  });
