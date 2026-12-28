
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Search,
  Package,
  FileText,
  CalendarDays,
  PlusCircle,
  MessageSquare,
  Bell,
  Store,
  UtensilsCrossed,
  ShieldCheck,
  Menu,
  X,
  Users,
  Eye,
  Star,
  Settings,
  Briefcase,
  type LucideIcon,
} from "lucide-react";

type Role = "customer" | "vendor" | "admin";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

const CUSTOMER_NAV: NavItem[] = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/vendors.ts", label: "Explore Caterers", icon: Search },
  { href: "/packages", label: "Packages", icon: Package },
  { href: "/quote", label: "Get Offers", icon: FileText },
  { href: "/dashboard/events", label: "My Events", icon: CalendarDays },
  { href: "/events/new", label: "Plan Multi-Vendor Event", icon: PlusCircle },
  { href: "/messages", label: "Messages", icon: MessageSquare },
  { href: "/notifications", label: "Notifications", icon: Bell },
];

const VENDOR_NAV: NavItem[] = [
  { href: "/vendor/dashboard", label: "Opportunities", icon: LayoutDashboard },
  { href: "/vendor/register/rfqs", label: "Discover Requests", icon: FileText },
  { href: "/vendor/my-work", label: "My Work", icon: Briefcase },
  { href: "/vendor/profile-builder", label: "Business Profile", icon: Store },
  { href: "/vendor/preview", label: "Preview Public Profile", icon: Eye },
  { href: "/vendor/menu", label: "Menu & Packages", icon: UtensilsCrossed },
  { href: "/vendor/onboarding", label: "Verification", icon: ShieldCheck },
  { href: "/messages", label: "Messages", icon: MessageSquare },
  { href: "/notifications", label: "Notifications", icon: Bell },
];

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: ShieldCheck },
  { href: "/admin/registrations.ts", label: "Registrations", icon: Users },
  { href: "/admin/users.ts", label: "Users", icon: Users },
  { href: "/admin/verifications", label: "Verifications", icon: Store },
  { href: "/admin/orders.ts", label: "All Orders", icon: Package },
  { href: "/admin/confirmations.ts", label: "Confirmations", icon: FileText },
  { href: "/admin/events.ts", label: "Events", icon: CalendarDays },
  { href: "/admin/quotations.ts", label: "Quotations", icon: FileText },
  { href: "/admin/disputes.ts", label: "Disputes", icon: ShieldCheck },
  { href: "/admin/reviews", label: "Reviews & Reports", icon: Star },
  { href: "/admin/announcements", label: "Announcements", icon: Bell },
  { href: "/admin/activity.ts", label: "Activity Log", icon: FileText },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

const ROLE_LABEL: Record<Role, string> = {
  customer: "CUSTOMER WORKSPACE",
  vendor: "BUSINESS WORKSPACE",
  admin: "ADMINISTRATION",
};

export function SidebarNav({
  role,
  userName,
}: {
  role: Role;
  userName: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const items =
    role === "admin"
      ? ADMIN_NAV
      : role === "vendor"
        ? VENDOR_NAV
        : CUSTOMER_NAV;

  const homeHref =
    role === "vendor"
      ? "/vendor/dashboard"
      : role === "admin"
        ? "/admin"
        : "/dashboard";

  const isActive = (href: string) => {
    if (pathname === href) return true;

    if (
      href === "/dashboard" ||
      href === "/vendor/dashboard" ||
      href === "/admin"
    ) {
      return false;
    }

    return pathname.startsWith(href + "/");
  };

  const renderLinks = () => (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
      <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#A69D91]">
        Workspace
      </p>

      {items.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            aria-current={active ? "page" : undefined}
            className={`group relative flex items-center gap-3 rounded-xl px-3 py-[11px] text-[13px] font-medium transition-all duration-200 ${
              active
                ? "bg-[#263A30] text-white shadow-[0_4px_12px_rgba(38,58,48,0.14)]"
                : "text-[#77746E] hover:bg-[#F5F1EB] hover:text-[#263A30]"
            }`}
          >
            <Icon
              className={`h-[17px] w-[17px] shrink-0 transition-colors ${
                active
                  ? "text-[#E8C5A8]"
                  : "text-[#A69D91] group-hover:text-[#B96748]"
              }`}
              strokeWidth={1.8}
            />
            <span className="min-w-0 flex-1">{item.label}</span>

            {active && (
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#E8C5A8]" />
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Mobile navigation header */}
      <div className="flex h-[60px] items-center justify-between border-b border-[#EEE7DE] bg-white px-4 md:hidden">
        <Link
          href={homeHref}
          className="text-[21px] font-bold tracking-[-0.06em] text-[#263A30]"
        >
          CaterHub<span className="text-[#B96748]">.</span>
        </Link>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="grid h-10 w-10 place-items-center rounded-xl border border-[#EEE7DE] text-[#555B53] transition-colors hover:bg-[#F5F1EB]"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
        >
          {open ? (
            <X className="h-[19px] w-[19px]" />
          ) : (
            <Menu className="h-[19px] w-[19px]" />
          )}
        </button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div
          className="fixed inset-0 z-[60] bg-[#18231D]/40 backdrop-blur-[2px] md:hidden"
          onClick={() => setOpen(false)}
        >
          <aside
            className="flex h-full w-[min(320px,86vw)] flex-col bg-[#FCFAF7] shadow-2xl animate-in slide-in-from-left duration-200"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EEE7DE] px-5 py-5">
              <div>
                <Link
                  href={homeHref}
                  onClick={() => setOpen(false)}
                  className="text-[21px] font-bold tracking-[-0.06em] text-[#263A30]"
                >
                  CaterHub<span className="text-[#B96748]">.</span>
                </Link>
                <p className="mt-1 text-[9px] font-bold tracking-[0.17em] text-[#A69D91]">
                  {ROLE_LABEL[role]}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid h-9 w-9 place-items-center rounded-xl text-[#77746E] transition-colors hover:bg-[#F0EBE4]"
                aria-label="Close navigation"
              >
                <X className="h-[18px] w-[18px]" />
              </button>
            </div>

            {renderLinks()}

            <div className="border-t border-[#EEE7DE] px-5 py-4">
              <p className="text-[10px] font-medium text-[#A69D91]">
                SIGNED IN AS
              </p>
              <p className="mt-1 truncate text-sm font-semibold text-[#263A30]">
                {userName || "Account"}
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden w-[252px] shrink-0 flex-col border-r border-[#EEE7DE] bg-white md:flex">
        <div className="flex h-[68px] items-center border-b border-[#EEE7DE] px-6">
          <Link
            href={homeHref}
            className="text-[23px] font-bold tracking-[-0.065em] text-[#263A30] transition-opacity hover:opacity-75"
          >
            CaterHub<span className="text-[#B96748]">.</span>
          </Link>
        </div>

        <div className="px-6 pb-1 pt-6">
          <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#A69D91]">
            {ROLE_LABEL[role]}
          </p>
        </div>

        {renderLinks()}

        <div className="border-t border-[#EEE7DE] px-5 py-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#A69D91]">
            Signed in as
          </p>
          <p className="mt-1 truncate text-[13px] font-semibold text-[#263A30]">
            {userName || role}
          </p>
        </div>
      </aside>
    </>
  );
}
