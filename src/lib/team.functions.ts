import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type AppRole = "editor" | "content_editor" | "moderator" | "complaint_reviewer" | "representative" | "resident";

async function assertSuperAdmin(supabase: any, userId: string) {
  const { data } = await supabase.rpc("has_role", { _user_id: userId, _role: "super_admin" });
  if (!data) throw new Error("শুধুমাত্র প্রধান প্রশাসক এই কাজটি করতে পারেন।");
}

export const inviteTeamMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { email: string; role: AppRole }) => input)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    await assertSuperAdmin(supabase, userId);
    const email = data.email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("সঠিক ইমেইল ঠিকানা দিন।");
    if (data.role === ("super_admin" as any)) throw new Error("প্রধান প্রশাসক ভূমিকা আমন্ত্রণে দেওয়া যায় না।");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: invited, error } = await supabaseAdmin.auth.admin.inviteUserByEmail(email);
    if (error) throw new Error("আমন্ত্রণ পাঠানো যায়নি: " + error.message);

    if (invited.user) {
      const { error: roleError } = await supabase.rpc("set_user_role", { _user_id: invited.user.id, _role: data.role, _grant: true });
      if (roleError) throw new Error("ভূমিকা সংরক্ষণ হয়নি।");
    }
    const { error: ie } = await supabase.from("admin_invites").insert({ email, role: data.role, invited_by: userId });
    if (ie) throw new Error("আমন্ত্রণ রেকর্ড সংরক্ষণ হয়নি।");
    return { ok: true };
  });

export const revokeTeamAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { userId: string }) => input)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    await assertSuperAdmin(supabase, userId);
    if (data.userId === userId) throw new Error("নিজের প্রবেশাধিকার প্রত্যাহার করা যাবে না।");

    const { data: isTargetSuper } = await supabase.rpc("has_role", { _user_id: data.userId, _role: "super_admin" });
    if (isTargetSuper) throw new Error("প্রধান প্রশাসকের প্রবেশাধিকার প্রত্যাহার করা যাবে না।");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: roles } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", data.userId);
    for (const r of roles ?? []) {
      const { error } = await supabase.rpc("set_user_role", { _user_id: data.userId, _role: r.role, _grant: false });
      if (error) throw new Error("ভূমিকা প্রত্যাহার হয়নি।");
    }
    return { ok: true };
  });

export const setTeamMemberActive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { userId: string; active: boolean }) => input)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    await assertSuperAdmin(supabase, userId);
    if (data.userId === userId) throw new Error("নিজের অ্যাকাউন্ট নিষ্ক্রিয় করা যাবে না।");
    const { data: isTargetSuper } = await supabase.rpc("has_role", { _user_id: data.userId, _role: "super_admin" });
    if (isTargetSuper) throw new Error("প্রধান প্রশাসকের অ্যাকাউন্ট নিষ্ক্রিয় করা যাবে না।");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.updateUserById(data.userId, {
      ban_duration: data.active ? "none" : "876000h",
    });
    if (error) throw new Error("অ্যাকাউন্ট হালনাগাদ হয়নি।");
    return { ok: true };
  });

export const listTeamMembers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context as any;
    await assertSuperAdmin(supabase, userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: usersPage } = await supabaseAdmin.auth.admin.listUsers({ perPage: 200 });
    const { data: roles } = await supabase.from("user_roles").select("user_id, role");
    const { data: invites } = await supabase.from("admin_invites").select("*").order("created_at", { ascending: false });
    return {
      users: (usersPage?.users ?? []).map((u) => ({
        id: u.id,
        email: u.email ?? "",
        created_at: u.created_at,
        banned: !!(u as any).banned_until && new Date((u as any).banned_until) > new Date(),
        roles: (roles ?? []).filter((r: any) => r.user_id === u.id).map((r: any) => r.role as string),
      })),
      invites: invites ?? [],
    };
  });
