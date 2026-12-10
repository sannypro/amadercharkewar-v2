import { supabase } from "@/integrations/supabase/client";

/** Staff/admins go to /admin, everyone else to /my. Server RPC decides staff status. */
export async function dashboardPathFor(userId: string): Promise<"/admin" | "/my"> {
  const { data } = await supabase.rpc("is_staff", { _user_id: userId });
  return data ? "/admin" : "/my";
}
