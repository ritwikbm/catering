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
} from "lucide-react";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
};

const CUSTOMER_NAV: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/caterers", label: "Explore Caterers", icon: Search },
  { href: "/packages", label: "Browse Packages", icon: Package },
  { href: "/quote", label: "Custom / Public Quote", icon: FileText },
  { href: "/dashboard/events", label: "My Events", icon: CalendarDays },
  { href: "/events/new", label: "New Multi-Vendor Event", icon: PlusCircle },
  { href: "/messages", label: "Messages", icon: MessageSquare },
  { href: "/notifications", label: "Notifications", icon: Bell },
];

const VENDOR_NAV: NavItem[] = [
  { href: "/vendor/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/vendor/onboarding", label: "Business Profile", icon: Store },
  { href: "/vendor/profile-builder", label: "Profile Builder & Gallery", icon: Store },
  { href: "/vendor/menu", label: "Food Menu & Packages", icon: UtensilsCrossed },
  { href: "/messages", label: "Messages", icon: MessageSquare },
  { href: "/notifications", label: "Notifications", icon: Bell },
];

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: ShieldCheck },
  { href: "/admin/registrations", label: "Registrations", icon: Users },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/vendors", label: "Vendors", icon: Store },
  { href: "/admin/verifications", label: "Verifications", icon: ShieldCheck },
  { href: "/admin/orders", label: "All Orders", icon: Package },
  { href: "/admin/confirmations", label: "Confirmations", icon: FileText },
  { href: "/admin/events", label: "Events", icon: CalendarDays },
  { href: "/admin/quotations", label: "Quotations", icon: FileText },
  { href: "/admin/disputes", label: "Disputes", icon: ShieldCheck },
  { href: "/admin/activity", label: "Activity Log", icon: FileText },
];

export function SidebarNav({
  role,
  userName,
}: {
  role: "customer" | "vendor" | "admin";
  userName: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const items =
    role === "admin" ? ADMIN_NAV : role === "vendor" ? VENDOR_NAV : CUSTOMER_NAV;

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
    <nav className="flex-1 space-y-1 overflow-y-auto p-3">
      {items.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.href);
        return (
          <Link
            key={item.label}
            href={item.href}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              active
                ? "bg-forest text-white"
                : "text-charcoal hover:bg-forest-soft"
            }`}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      <div className="flex items-center justify-between border-b border-charcoal/10 bg-white px-4 py-3 md:hidden">
        <Link
          href={
            role === "vendor"
              ? "/vendor/dashboard"
              : role === "admin"
              ? "/admin"
              : "/dashboard"
          }
          className="flex items-center gap-2 font-semibold text-forest"
        >
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-forest text-white">
            C
          </span>
          CaterHub BD
        </Link>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="grid h-10 w-10 place-items-center rounded-xl border border-charcoal/15"
          aria-label="Toggle navigation"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/30 md:hidden"
          onClick={() => setOpen(false)}
        >
          <div
            className="h-full w-72 bg-white p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="font-semibold text-forest-deep">
                {userName || "Menu"}
              </span>
              <button type="button" onClick={() => setOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderLinks()}
          </div>
        </div>
      )}

      <aside className="hidden w-64 shrink-0 flex-col border-r border-charcoal/10 bg-white md:flex">
        <div className="flex h-16 items-center gap-2 border-b border-charcoal/10 px-5 font-semibold text-forest">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-forest text-white">
            C
          </span>
          CaterHub BD
        </div>
        {renderLinks()}
        <div className="border-t border-charcoal/10 p-4 text-xs text-muted">
          Signed in as{" "}
          <span className="font-medium text-charcoal">
            {userName || role}
          </span>
        </div>
      </aside>
    </>
  );
}