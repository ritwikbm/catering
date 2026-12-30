import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { AppShellChrome } from "@/components/app/app-shell-chrome";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const supabase: any = createClient();
  // This is presentation context only (name and navigation). Do not use this
  // session snapshot to authorize access; protected pages/actions must verify
  // the user server-side and database access remains protected by RLS.
  const { data: { session } } = await supabase.auth.getSession();
  const user = session?.user ?? null;

  if (!user) {
    return (
      <AppShellChrome loggedIn={false} userName="" role="customer" canAdmin={false} canVendor={false} unread={0}>
        {children}
      </AppShellChrome>
    );
  }

  const [{ data: profile }, { data: roles }, { data: vendorMember }, { count: unreadCount }] =
    await Promise.all([
      supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", user.id),
      supabase.from("vendor_members").select("vendor_id, vendors(business_name)").eq("user_id", user.id).eq("is_active", true).maybeSingle(),
      supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("is_read", false),
    ]);

  const roleList: string[] = (roles ?? []).map((r: any) => String(r.role || ""));
  const canAdmin = roleList.includes("admin");
  const canVendor = Boolean((vendorMember as any)?.vendor_id) || roleList.includes("vendor");

  let savedMode: string | undefined;
  try { savedMode = cookies().get("caterhub_mode")?.value; } catch {}

  const role: "customer" | "vendor" | "admin" = canAdmin
    ? savedMode === "vendor" ? "vendor" : savedMode === "customer" ? "customer" : "admin"
    : canVendor ? "vendor" : "customer";

  const userName = (profile as any)?.full_name || user.email || "User";
  const vendorName = (vendorMember as any)?.vendors?.business_name;
  const unread = typeof unreadCount === "number" ? unreadCount : 0;

  return (
    <AppShellChrome
      loggedIn
      userName={userName}
      vendorName={vendorName}
      role={role}
      canAdmin={canAdmin}
      canVendor={canVendor}
      unread={unread}
    >
      {children}
    </AppShellChrome>
  );
}