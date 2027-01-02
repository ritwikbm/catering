import { readOriginProfile, readOriginIdentity } from "@/lib/supabase/origin-profile";
import { readActiveWorkspaceVendor, readWorkspaceRoles } from "@/lib/workspace-reads";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { AppShellChrome } from "@/components/app/app-shell-chrome";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const requestHeaders = await headers();
  const pathname = requestHeaders.get("x-caterhub-pathname") || "";
  const originRead = pathname === "/profile" || pathname === "/messages";
  const identity = originRead ? await readOriginIdentity() : null;
  const userId = originRead ? identity?.id : requestHeaders.get("x-caterhub-user-id");
  const userEmail = originRead ? (identity?.email || "") : (requestHeaders.get("x-caterhub-user-email") || "");
  const encodedUserName = requestHeaders.get("x-caterhub-user-name") || "";
  let userName = userEmail || "User";
  try {
    if (encodedUserName) userName = decodeURIComponent(encodedUserName);
  } catch {
    // Fall back to email if a malformed header is ever received.
  }

  if (!userId) {
    return (
      <AppShellChrome loggedIn={false} userName="" role="customer" canAdmin={false} canVendor={false} unread={0}>
        {children}
      </AppShellChrome>
    );
  }

  // The edge no longer fetches profile data for reads of these pages.
  // Both pages also enforce this check independently on client navigation.
  if (originRead) {
    const profile = await readOriginProfile(userId);
    if (!profile) return <main role="alert" className="p-6">Could not verify your account. Please retry.</main>;
    userName = profile.full_name || userName;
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
      readWorkspaceRoles(userId),
      readActiveWorkspaceVendor(userId),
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
