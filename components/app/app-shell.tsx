import Link from "next/link";
import { cookies } from "next/headers";
import { Search, LogOut, Bell } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { signOutAction } from "@/lib/actions/auth";
import { SidebarNav } from "@/components/app/sidebar-nav";
import { RoleSwitcher } from "@/components/app/role-switcher";
import { MobileBottomNav } from "@/components/app/mobile-bottom-nav";
import { Button } from "@/components/ui/button";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col bg-cream">
        <header className="sticky top-0 z-40 border-b border-charcoal/10 bg-cream/90 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2 font-semibold text-forest">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-forest text-white">C</span>
              CaterHub BD
            </Link>
            <div className="flex items-center gap-2">
              <Link href="/login"><Button variant="ghost" size="sm">Login</Button></Link>
              <Link href="/register"><Button size="sm">Create Account</Button></Link>
            </div>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-charcoal/10 bg-white py-6 text-center text-xs text-muted">
          © {new Date().getFullYear()} CaterHub BD
        </footer>
      </div>
    );
  }

  const [
    { data: profile },
    { data: roles },
    { data: vendorMember },
    { count: unreadCount },
  ] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).single(),
    supabase.from("user_roles").select("role").eq("user_id", user.id),
    supabase.from("vendor_members")
      .select("vendor_id, vendors(business_name)")
      .eq("user_id", user.id).eq("is_active", true).maybeSingle(),
    supabase.from("notifications").select("id", { count: "exact", head: true })
      .eq("user_id", user.id).eq("is_read", false),
  ]);

  const roleList: string[] = (roles ?? []).map((r: any) => String(r.role || ""));
  const canAdmin = roleList.includes("admin");
  const canVendor = Boolean((vendorMember as any)?.vendor_id);

  let savedMode: string | undefined;
  try {
    savedMode = cookies().get("caterhub_mode")?.value;
  } catch {
    savedMode = undefined;
  }

  const role: "customer" | "vendor" | "admin" = canAdmin
    ? savedMode === "vendor"
      ? "vendor"
      : savedMode === "customer"
      ? "customer"
      : "admin"
    : canVendor
    ? "vendor"
    : "customer";

  const profileName = (profile as any)?.full_name as string | undefined;
  const userName = profileName || user.email || "User";
  const vendorName = (vendorMember as any)?.vendors?.business_name as string | undefined;
  const unread = typeof unreadCount === "number" ? unreadCount : 0;

  return (
    <div className="flex min-h-screen bg-cream">
      <SidebarNav role={role} userName={vendorName || userName} />
      <div className="flex min-w-0 flex-1 flex-col">
        {canAdmin && role !== "admin" && (
          <div className="sticky top-0 z-40 flex items-center justify-between gap-2 border-b border-amber-300 bg-amber-100 px-4 py-2 text-xs text-amber-900">
            <span>
              <strong>Preview:</strong> Viewing as {role} (Admin signed in)
            </span>
            <Link href="/admin" className="rounded-lg bg-amber-900 px-2 py-1 text-white">
              Back to Admin
            </Link>
          </div>
        )}

        <div className="flex items-center justify-between border-b border-charcoal/10 bg-white px-4 py-2 md:hidden">
          <span className="truncate text-xs font-medium text-muted">{userName}</span>
          <div className="flex items-center gap-2">
            <Link href="/notifications" className="relative rounded-lg p-2 text-muted">
              <Bell className="h-4 w-4" />
              {unread > 0 && (
                <span className="absolute -right-1 -top-1 rounded-full bg-terracotta px-1 text-[9px] text-white">
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </Link>
            <form action={signOutAction}>
              <button type="submit" className="inline-flex items-center gap-1 rounded-lg border border-charcoal/15 px-2 py-1 text-xs">
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </button>
            </form>
          </div>
        </div>

        <header className="sticky top-0 z-30 hidden h-16 items-center justify-between border-b border-charcoal/10 bg-white/90 px-6 backdrop-blur md:flex">
          <form
            action="/caterers"
            className="flex w-72 items-center gap-2 rounded-xl border border-charcoal/15 bg-cream/50 px-3"
          >
            <Search className="h-4 w-4 text-muted" />
            <input
              name="q"
              placeholder="Search caterers, packages..."
              className="h-9 w-full bg-transparent text-sm outline-none"
            />
          </form>
          <div className="flex items-center gap-3">
            <RoleSwitcher activeMode={role} canAdmin={canAdmin} />
            <Link
              href="/messages"
              className="rounded-xl px-3 py-1.5 text-sm text-muted hover:bg-forest-soft"
            >
              Messages
            </Link>
            <Link
              href="/notifications"
              className="relative rounded-xl px-3 py-1.5 text-sm text-muted hover:bg-forest-soft"
            >
              Notifications
              {unread > 0 && (
                <span className="ml-1 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-terracotta px-1 text-[11px] font-semibold text-white">
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </Link>
            <span className="rounded-xl px-3 py-1.5 text-sm font-medium text-forest-deep">
              {userName}
            </span>
            <form action={signOutAction}>
              <Button variant="secondary" size="sm" type="submit">
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </Button>
            </form>
          </div>
        </header>

        <main className="flex-1 p-4 pb-24 md:p-8 md:pb-8">{children}</main>
      </div>
      <MobileBottomNav role={role} />
    </div>
  );
}