"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/**
 * Admin-only workspace preview switch.
 * The selected mode is stored in a short-lived, HTTP-only cookie and is
 * only read by the server-side AppShell. This never changes database roles.
 */
export async function switchRoleModeAction(formData: FormData): Promise<void> {
  const mode = String(formData.get("mode") || "").trim();

  if (mode !== "admin" && mode !== "vendor" && mode !== "customer") {
    return;
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Never trust the client-side canAdmin flag; verify the role on the server.
  const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");
  if (adminError || isAdmin !== true) {
    redirect("/dashboard");
  }

  const cookieStore = cookies();
  cookieStore.set("caterhub_mode", mode, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,
  });

  revalidatePath("/", "layout");
  redirect(mode === "admin" ? "/admin" : mode === "vendor" ? "/vendor/dashboard" : "/dashboard");
}
