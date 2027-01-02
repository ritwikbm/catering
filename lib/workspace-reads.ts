import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { activeVendor } from "@/lib/active-vendor";

// React cache is scoped to a single server render, never a cross-user/TTL cache.
export const readWorkspaceRoles = cache(async (userId: string) => {
  const supabase = await createClient();
  return supabase.from("user_roles").select("role").eq("user_id", userId);
});

export const readActiveWorkspaceVendor = cache(async (userId: string) => {
  const supabase = await createClient();
  return activeVendor(supabase.from("vendor_members").select("vendor_id, vendors(business_name)"), userId);
});
