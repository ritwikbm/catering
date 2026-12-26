import Link from "next/link";
import { cookies } from "next/headers";
import { Search, LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { signOutAction } from "@/lib/actions/auth";
import { switchRoleModeAction } from "@/lib/actions/role-switch";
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
        <link rel="manifest" href="/manifest.webmanifest" />
        <meta name="theme-color" content="#14532d" />
        <header className="sticky top-0 z-40 border-b border-charcoal/10 bg-cream/90 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2 font-semibold text-forest">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-forest text-white">C</span>
              CaterHub <span className="text-terracotta">BD</span>
            </Link>
            <div className="flex items-center gap-2">
              <Link href="/how-it-works" className="hidden px-3 text-sm text-muted hover:text-forest sm:inline">How it works</Link>
              <Link href="/login"><Button variant="ghost" size="sm">Login</Button></Link>
              <Link href="/register"><Button size="sm">Create Account</Button></Link>
            </div>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-charcoal/10 bg-white py-6 text-center text-xs text-muted">
          © {new Date().getFullYear()} CaterHub BD — Great Food. Perfect Events. The Right Caterer.
        </footer>
      </div>
    );
  }

  const [{ data: profile }, { data: roles }, { data: vendorMember }, { count: unreadCount }] = await Promise.all([
    supabase.from("profiles").select("full_name, contact_verified").eq("id", user.id).single(),
    supabase.from("user_roles").select("role").eq("user_id", user.id),
    supabase.from("vendor_members").select("vendor_id, vendors(business_name)").eq("user_id", user.id).eq("is_active", true).maybeSingle(),
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("is_read", false),
  ]);

  const roleList = (roles ?? []).map((r: any) => r.role as string);
  const canAdmin = roleList.includes("admin");
  const canVendor = Boolean(vendorMember);
  const savedMode = cookies().get("caterhub_mode")?.value;

  const role: "customer" | "vendor" | "admin" =
    savedMode === "admin" && canAdmin ? "admin"
    : savedMode === "vendor" && canVendor ? "vendor"
    : canAdmin ? "admin"
    : canVendor ? "vendor"
    : "customer";

  const userName = (profile?.full_name as string | undefined) || user.email || "User";
  const vendorName = (vendorMember as { vendors?: { business_name?: string } } | null)?.vendors?.business_name;

  return (
    <div className="flex min-h-screen bg-cream">
      <link rel="manifest" href="/manifest.webmanifest" />
      <meta name="theme-color" content="#14532d" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <SidebarNav role={role} userName={vendorName || userName} />
      <div className="flex min-w-0 flex-1 flex-col">
        {canAdmin && role !== "admin" && (
          <div className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-2 border-b border-amber-300 bg-amber-100 px-4 py-2 text-xs text-amber-900">
            <span>
              <strong>Preview Mode:</strong> Viewing as {role === "vendor" ? "Vendor" : "Customer"} (signed in as Admin).
            </span>
            <form action={switchRoleModeAction}>
              <input type="hidden" name="mode" value="admin" />
              <button type="submit" className="rounded-lg bg-amber-900 px-2.5 py-1 text-[11px] font-medium text-white">
                Return to Admin
              </button>
            </form>
          </div>
        )}
        <header className="sticky top-0 z-30 hidden h-16 items-center justify-between border-b border-charcoal/10 bg-white/90 px-6 backdrop-blur md:flex">
          <form action="/caterers" className="flex w-72 items-center gap-2 rounded-xl border border-charcoal/15 bg-cream/50 px-3">
            <Search className="h-4 w-4 text-muted" />
            <input name="q" placeholder="Search caterers, packages, cuisines..." className="h-9 w-full bg-transparent text-sm outline-none" />
          </form>
          <div className="flex items-center gap-3">
            <RoleSwitcher activeMode={role} canAdmin={canAdmin} canVendor={canVendor} />
            <Link href="/messages" className="rounded-xl px-3 py-1.5 text-sm text-muted hover:bg-forest-soft hover:text-forest">Messages</Link>
            <Link href="/notifications" className="relative rounded-xl px-3 py-1.5 text-sm text-muted hover:bg-forest-soft hover:text-forest">
              Notifications
              {typeof unreadCount === "number" && unreadCount > 0 ? (
                <span className="ml-1 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-terracotta px-1 text-[11px] font-semibold text-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              ) : null}
            </Link>
            <span className="rounded-xl px-3 py-1.5 text-sm font-medium text-forest-deep">{userName}</span>
            <form action={signOutAction}>
              <Button variant="secondary" size="sm" type="submit"><LogOut className="h-3.5 w-3.5" /> Sign out</Button>
            </form>
          </div>
        </header>
        <main className="flex-1 p-4 pb-24 md:p-8 md:pb-8">{children}</main>
      </div>
      <MobileBottomNav role={role} />
    </div>
  );
}