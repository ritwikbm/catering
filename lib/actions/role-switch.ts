"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function switchRoleModeAction(formData: FormData): Promise<void> {
  const mode = String(formData.get("mode") || "customer");
  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: isAdmin } = await supabase.rpc("is_admin");
  const { data: vm } = await supabase
    .from("vendor_members")
    .select("vendor_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  let allowed = "customer";
  if (mode === "admin" && isAdmin) allowed = "admin";
  else if (mode === "vendor" && vm?.vendor_id) allowed = "vendor";

  cookies().set("caterhub_mode", allowed, { path: "/", maxAge: 60 * 60 * 24 * 30 });

  if (allowed === "admin") redirect("/admin");
  if (allowed === "vendor") redirect("/vendor/dashboard");
  redirect("/dashboard");
}