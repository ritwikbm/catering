
"use client";

import { BackLink } from "@/components/app/back-link";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Bell, Search } from "lucide-react";
import { WorkspaceRefresh } from "@/components/app/workspace-refresh";
import { SidebarNav } from "@/components/app/sidebar-nav";
import { MobileBottomNav } from "@/components/app/mobile-bottom-nav";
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
    [
      "/login",
      "/register",
      "/become-a-vendor",
      "/forgot-password",
      "/account-suspended",
    ].some((p) => pathname === p || pathname.startsWith(p + "/")) ||
    pathname === "/vendor/register" ||
    pathname.startsWith("/auth");

  const dashboardHref =
    role === "admin"
      ? "/admin"
      : role === "vendor"
        ? "/vendor/dashboard"
        : "/dashboard";

  if (!loggedIn || pathname === "/") {
    return (
      <div className="flex min-h-screen flex-col bg-[#FCFAF7]">
        <header className="sticky top-0 z-40 border-b border-[#EEE7DE]/80 bg-[#FCFAF7]/95 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 md:h-[72px] md:px-8">
            <Link
              href="/"
              className="text-[22px] font-bold tracking-[-0.06em] text-[#263A30]"
            >
              CaterHub<span className="text-[#B96748]">.</span>
            </Link>

            <div className="flex items-center gap-2">
              <Link href="/login">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-10 rounded-xl px-3 text-[#514F49] sm:px-4"
                >
                  Log in
                </Button>
              </Link>

              <Link href="/register">
                <Button
                  size="sm"
                  className="h-10 rounded-xl bg-[#263A30] px-4 text-white hover:bg-[#1B3026] sm:px-5"
                >
                  Get Started
                </Button>
              </Link>
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1">{children}</main>

        <footer className="border-t border-[#EEE7DE] bg-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-xs text-[#89847C] sm:px-6 md:flex-row md:items-center md:justify-between md:px-8">
            <span className="text-sm font-bold tracking-tight text-[#263A30]">
              CaterHub<span className="text-[#B96748]">.</span>
            </span>
            <span>
              © {new Date().getFullYear()} CaterHub BD. All rights reserved.
            </span>
            <Link
              href="/how-it-works"
              className="transition-colors hover:text-[#B96748]"
            >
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
        <header className="border-b border-[#EEE7DE] bg-white/95 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-5">
            {pathname === "/account-suspended" ? (
              <span className="text-sm font-bold tracking-tight text-[#263A30]">
                CaterHub<span className="text-[#B96748]">.</span>
              </span>
            ) : (
              <Link
                href={dashboardHref}
                aria-label="Back to workspace"
                title="Back to workspace"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[#263A30] hover:bg-[#F5F1EB] hover:text-[#B96748]"
              >
                <ArrowLeft className="h-5 w-5" />
              </Link>
            )}

            <span className="max-w-[42%] truncate text-xs text-[#89847C]">
              {userName}
            </span>
          </div>
        </header>

        <main className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
          {children}
        </main>
      </div>
    );
  }

  const workspaceLabel =
    role === "vendor"
      ? "Business workspace"
      : role === "admin"
        ? "Administration"
        : "Your workspace";

  return (
    <div className="flex h-[100dvh] min-h-0 min-w-0 overflow-hidden bg-[#FCFAF7]">
      <WorkspaceRefresh role={role} />
      <SidebarNav
        role={role}
        userName={vendorName || userName}
      />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {canAdmin && role !== "admin" && (
          <div className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
            <span>
              <strong>Preview mode</strong>
              <span className="ml-1 opacity-80">
                Viewing as {role}
              </span>
            </span>

            <BackLink href="/admin" label="Back to Admin" className="bg-amber-900 text-white hover:bg-amber-800" />
          </div>
        )}

        {/* Single mobile header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#EEE7DE] bg-white/95 px-4 backdrop-blur-xl md:h-16 md:px-6 lg:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href={dashboardHref}
              className="shrink-0 text-[21px] font-bold tracking-[-0.06em] text-[#263A30]"
            >
              CaterHub<span className="text-[#B96748]">.</span>
            </Link>

            <div className="min-w-0 border-l border-[#EEE7DE] pl-3">
              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[#A69D91]">
                {workspaceLabel}
              </p>
              <Link
                href="/profile"
                aria-label="Open profile"
                className="block max-w-[150px] truncate text-xs font-semibold text-[#263A30] hover:text-[#A45D41] sm:max-w-[220px]"
              >
                {userName}
              </Link>
            </div>
          </div>

          <Link
            href="/notifications"
            aria-label="Notifications"
            className="relative grid h-11 w-11 shrink-0 place-items-center rounded-xl text-[#555B53] transition-colors hover:bg-[#F5F1EB]"
          >
            <Bell className="h-[19px] w-[19px]" />

            {unread > 0 && (
              <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#C86B4A]" />
            )}
          </Link>
        </header>

        {/* Desktop header */}
        <header className="sticky top-0 z-30 hidden h-[68px] items-center justify-between border-b border-[#EEE7DE] bg-white/95 px-6 backdrop-blur-xl lg:flex">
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
          </form>

          <div className="flex items-center gap-2">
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

            <span className="max-w-[180px] truncate text-[13px] font-semibold text-[#263A30]">
              {userName}
            </span>
          </div>
        </header>

        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 sm:pt-6 md:pb-10 md:pt-7 lg:px-8">
          <div className={`mx-auto w-full max-w-[1440px] min-w-0 ${pathname === "/messages" ? "h-full" : ""}`}>
            {children}
          </div>
        </main>
      </div>

      <MobileBottomNav role={role} />
    </div>
  );
}
