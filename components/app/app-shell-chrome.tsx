
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, LogOut, Search, MessageSquare } from "lucide-react";
import { SidebarNav } from "@/components/app/sidebar-nav";
import { MobileBottomNav } from "@/components/app/mobile-bottom-nav";
import { RoleSwitcher } from "@/components/app/role-switcher";
import { signOutAction } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";

type Role = "customer" | "vendor" | "admin";

export function AppShellChrome({
  loggedIn,
  userName,
  vendorName,
  role,
  canAdmin,
  canVendor,
  unread,
  children,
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

  const dashboardHref =
    role === "admin"
      ? "/admin"
      : role === "vendor"
        ? "/vendor/dashboard"
        : "/dashboard";

  if (!loggedIn) {
    return (
      <div className="flex min-h-screen flex-col bg-[#FCFAF7]">
        <header className="sticky top-0 z-40 border-b border-[#EEE7DE]/80 bg-[#FCFAF7]/90 backdrop-blur-xl">
          <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 md:px-8">
            <Link
              href="/"
              className="text-[22px] font-bold tracking-[-0.06em] text-[#263A30] transition-opacity hover:opacity-75"
            >
              CaterHub<span className="text-[#B96748]">.</span>
            </Link>

            <div className="flex items-center gap-2">
              <Link href="/login">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-10 rounded-xl px-4 text-[#514F49] hover:bg-[#F1ECE5]"
                >
                  Log in
                </Button>
              </Link>

              <Link href="/register">
                <Button
                  size="sm"
                  className="h-10 rounded-xl bg-[#263A30] px-5 text-white shadow-sm hover:bg-[#1B3026]"
                >
                  Get Started
                </Button>
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-[#EEE7DE] bg-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-7 text-xs text-[#89847C] md:flex-row md:items-center md:justify-between md:px-8">
            <span className="text-sm font-bold tracking-tight text-[#263A30]">
              CaterHub<span className="text-[#B96748]">.</span>
            </span>
            <span>© {new Date().getFullYear()} CaterHub BD. All rights reserved.</span>
            <Link href="/how-it-works" className="transition-colors hover:text-[#B96748]">
              How it works
            </Link>
          </div>
        </footer>
      </div>
    );
  }

  if (isAuthPage) {
    return (
      <div className="min-h-screen bg-[#FCFAF7]">
        <header className="border-b border-[#EEE7DE] bg-white/90 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-5">
            <Link
              href={dashboardHref}
              className="text-sm font-semibold text-[#263A30] transition-colors hover:text-[#B96748]"
            >
              ← Back to {role === "vendor" ? "Vendor Dashboard" : role === "admin" ? "Admin" : "Dashboard"}
            </Link>
            <span className="max-w-[45%] truncate text-xs text-[#89847C]">
              {userName}
            </span>
          </div>
        </header>
        <main className="mx-auto max-w-4xl px-4 py-7 md:py-10">{children}</main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#FCFAF7]">
      <SidebarNav role={role} userName={vendorName || userName} />

      <div className="flex min-w-0 flex-1 flex-col">
        {canAdmin && role !== "admin" && (
          <div className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
            <span>
              <strong>Preview mode</strong>
              <span className="ml-1 opacity-80">Viewing as {role}</span>
            </span>
            <Link
              href="/admin"
              className="shrink-0 rounded-lg bg-amber-900 px-3 py-1.5 font-semibold text-white transition-colors hover:bg-amber-800"
            >
              Back to Admin
            </Link>
          </div>
        )}

        <div className="flex items-center justify-between border-b border-[#EEE7DE] bg-white px-4 py-2.5 md:hidden">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#A69D91]">
              {role === "vendor" ? "Business workspace" : role === "admin" ? "Administration" : "Your workspace"}
            </p>
            <p className="truncate text-xs font-semibold text-[#263A30]">{userName}</p>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <Link
              href="/notifications"
              aria-label="Notifications"
              className="relative grid h-9 w-9 place-items-center rounded-xl text-[#77746E] transition-colors hover:bg-[#F5F1EB]"
            >
              <Bell className="h-[17px] w-[17px]" />
              {unread > 0 && (
                <span className="absolute right-1 top-1 h-2 w-2 rounded-full border-2 border-white bg-[#C86B4A]" />
              )}
            </Link>
            <form action={signOutAction}>
              <button
                type="submit"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#EEE7DE] px-3 text-xs font-medium text-[#77746E] transition-colors hover:border-[#D8C6B4] hover:bg-[#F8F4EF]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </form>
          </div>
        </div>

        <header className="sticky top-0 z-30 hidden h-[68px] items-center justify-between border-b border-[#EEE7DE] bg-white/90 px-6 backdrop-blur-xl lg:flex">
          <form
            action="/caterers"
            className="flex h-10 w-full max-w-[340px] items-center gap-3 rounded-xl border border-[#EEE7DE] bg-[#FCFAF7] px-3.5 transition-colors focus-within:border-[#C9A78F]"
          >
            <Search className="h-4 w-4 shrink-0 text-[#A69D91]" />
            <input
              name="q"
              placeholder="Search caterers, packages..."
              className="h-full w-full bg-transparent text-[13px] text-[#303B32] outline-none placeholder:text-[#A69D91]"
            />
            <kbd className="hidden rounded-md border border-[#E8E0D6] bg-white px-1.5 py-0.5 text-[10px] text-[#A69D91] xl:inline">
              Search
            </kbd>
          </form>

          <div className="flex items-center gap-2">
            <RoleSwitcher activeMode={role} canAdmin={canAdmin} />

            <Link
              href="/messages"
              className="inline-flex h-10 items-center gap-2 rounded-xl px-3 text-[13px] font-medium text-[#77746E] transition-colors hover:bg-[#F5F1EB] hover:text-[#263A30]"
            >
              <MessageSquare className="h-4 w-4" />
              Messages
            </Link>

            <Link
              href="/notifications"
              className="relative inline-flex h-10 items-center gap-2 rounded-xl px-3 text-[13px] font-medium text-[#77746E] transition-colors hover:bg-[#F5F1EB] hover:text-[#263A30]"
            >
              <Bell className="h-4 w-4" />
              Notifications
              {unread > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#C86B4A] px-1 text-[10px] font-bold text-white">
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </Link>

            <div className="mx-2 h-7 w-px bg-[#EEE7DE]" />

            <span className="max-w-[160px] truncate text-[13px] font-semibold text-[#263A30]">
              {userName}
            </span>

            <form action={signOutAction}>
              <Button
                variant="secondary"
                size="sm"
                type="submit"
                className="h-9 rounded-xl border-[#EEE7DE] text-[#77746E] hover:bg-[#F5F1EB]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </Button>
            </form>
          </div>
        </header>

        <main className="min-h-0 flex-1 px-4 py-5 pb-28 sm:px-6 md:py-7 md:pb-10 lg:px-8">
          <div className="mx-auto w-full max-w-[1440px]">{children}</div>
        </main>
      </div>

      <MobileBottomNav role={role} />
    </div>
  );
}
