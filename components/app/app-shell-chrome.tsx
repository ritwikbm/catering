"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, LogOut, Search } from "lucide-react";
import { SidebarNav } from "@/components/app/sidebar-nav";
import { MobileBottomNav } from "@/components/app/mobile-bottom-nav";
import { RoleSwitcher } from "@/components/app/role-switcher";
import { signOutAction } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";

type Role = "customer" | "vendor" | "admin";

export function AppShellChrome({
  loggedIn, userName, vendorName, role, canAdmin, canVendor, unread, children,
}: {
  loggedIn: boolean;
  userName: string;
  vendorName?: string;
  role: Role;
  canAdmin: boolean;
  canVendor: boolean;
  unread: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "/";
  const isAuthPage =
    ["/login", "/register", "/vendor/register", "/become-a-vendor", "/forgot-password"].some(
      (p) => pathname === p || pathname.startsWith(p + "/")
    ) || pathname.startsWith("/auth");

  const dashboardHref = role === "admin" ? "/admin" : role === "vendor" ? "/vendor/dashboard" : "/dashboard";

  if (!loggedIn) {
    return (
      <div className="flex min-h-screen flex-col bg-cream">
        <header className="sticky top-0 z-40 border-b border-charcoal/10 bg-cream/90 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2 font-semibold text-forest">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-forest text-white">C</span>
              CaterHub BD
            </Link>
            <div className="flex items-center gap-2">
              <Link href="/how-it-works" className="hidden px-3 text-sm text-muted sm:inline">How it works</Link>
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

  if (isAuthPage) {
    return (
      <div className="min-h-screen bg-cream">
        <header className="border-b border-charcoal/10 bg-white">
          <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
            <Link href={dashboardHref} className="text-sm font-medium text-forest">← Back to {role === "vendor" ? "Vendor Dashboard" : role === "admin" ? "Admin" : "Dashboard"}</Link>
            <span className="text-xs text-muted">{userName}</span>
          </div>
        </header>
        <main className="mx-auto max-w-4xl p-4">{children}</main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-cream">
      <SidebarNav role={role} userName={vendorName || userName} />
      <div className="flex min-w-0 flex-1 flex-col">
        {canAdmin && role !== "admin" && (
          <div className="sticky top-0 z-40 flex items-center justify-between border-b border-amber-300 bg-amber-100 px-4 py-2 text-xs text-amber-900">
            <span><strong>Preview:</strong> Viewing as {role} (Admin signed in)</span>
            <Link href="/admin" className="rounded-lg bg-amber-900 px-2 py-1 text-white">Back to Admin</Link>
          </div>
        )}

        <div className="flex items-center justify-between border-b border-charcoal/10 bg-white px-4 py-2 md:hidden">
          <span className="truncate text-xs font-medium text-muted">{userName}</span>
          <div className="flex items-center gap-2">
            <Link href="/notifications" className="relative rounded-lg p-2 text-muted">
              <Bell className="h-4 w-4" />
              {unread > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-terracotta px-1 text-[9px] text-white">{unread > 99 ? "99+" : unread}</span>}
            </Link>
            <form action={signOutAction}>
              <button type="submit" className="inline-flex items-center gap-1 rounded-lg border border-charcoal/15 px-2 py-1 text-xs">
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </button>
            </form>
          </div>
        </div>

        <header className="sticky top-0 z-30 hidden h-16 items-center justify-between border-b border-charcoal/10 bg-white/90 px-6 backdrop-blur md:flex">
          <form action="/caterers" className="flex w-72 items-center gap-2 rounded-xl border border-charcoal/15 bg-cream/50 px-3">
            <Search className="h-4 w-4 text-muted" />
            <input name="q" placeholder="Search caterers, packages..." className="h-9 w-full bg-transparent text-sm outline-none" />
          </form>
          <div className="flex items-center gap-3">
            <RoleSwitcher activeMode={role} canAdmin={canAdmin} />
            <Link href="/messages" className="rounded-xl px-3 py-1.5 text-sm text-muted hover:bg-forest-soft">Messages</Link>
            <Link href="/notifications" className="relative rounded-xl px-3 py-1.5 text-sm text-muted hover:bg-forest-soft">
              Notifications
              {unread > 0 && <span className="ml-1 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-terracotta px-1 text-[11px] font-semibold text-white">{unread > 99 ? "99+" : unread}</span>}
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