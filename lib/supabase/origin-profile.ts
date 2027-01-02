import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { chatId } from "@/lib/chat";

// Validate the signed token at the origin. Never trust a user object in
// request cookies or the middleware's unverified session refresh result.
export const readOriginIdentity = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const id = !error && typeof data?.claims?.sub === "string" ? data.claims.sub : "";
  if (!id || !chatId(id)) return null;
  return { id, email: typeof data?.claims?.email === "string" ? data.claims.email : "" };
});

// Per-server-render only. Never reuse private profile/suspension data between requests.
// The caller must supply an identity verified by middleware or getClaims.
export const readOriginProfile = cache(async (userId: string) => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("full_name, is_suspended")
    .eq("id", userId)
    .maybeSingle();
  if (data?.is_suspended === true) redirect("/account-suspended");
  if (error || !data) return null;
  return data;
});
