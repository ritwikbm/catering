import { activeVendor } from "@/lib/active-vendor";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { AppShellChrome } from "@/components/app/app-shell-chrome";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const requestHeaders = await headers();
  const userId = requestHeaders.get("x-caterhub-user-id");
  const userEmail = requestHeaders.get("x-caterhub-user-email") || "";
  const encodedUserName = requestHeaders.get("x-caterhub-user-name") || "";
  let userName = userEmail || "User";
  try {
    if (encodedUserName) userName = decodeURIComponent(encodedUserName);
  } catch {
    // Fall back to email if a malformed header is ever received.
  }
  const pathname = requestHeaders.get("x-caterhub-pathname") || "";

  if (!userId) {
    return (
      <AppShellChrome loggedIn={false} userName="" role="customer" canAdmin={false} canVendor={false} unread={0}>
        {children}
      </AppShellChrome>
    );
  }

  // The public landing page does not need workspace role or notification queries.
  if (pathname === "/") {
    return (
      <AppShellChrome loggedIn userName={userName} role="customer" canAdmin={false} canVendor={false} unread={0}>
        {children}
      </AppShellChrome>
    );
  }

  const supabase: any = await createClient();
  const [{ data: roles }, { data: vendorMember }, { count: unreadCount }] =
    await Promise.all([
      supabase.from("user_roles").select("role").eq("user_id", userId),
      activeVendor(supabase.from("vendor_members").select("vendor_id, vendors(business_name)"), userId),
      supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("is_read", false),
    ]);

  const roleList: string[] = (roles ?? []).map((r: any) => String(r.role || ""));
  const canAdmin = roleList.includes("admin");
  const canVendor = Boolean((vendorMember as any)?.vendor_id) || roleList.includes("vendor");

  const role: "customer" | "vendor" | "admin" = canAdmin
    ? "admin"
    : canVendor
      ? "vendor"
      : "customer";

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
