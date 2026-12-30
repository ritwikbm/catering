"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Activity,
  MessageSquare,
  User,
  LayoutDashboard,
  Briefcase,
  Store,
  ShieldCheck,
  Package,
  Bell,
  Settings,
  type LucideIcon,
} from "lucide-react";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

type RoleKey = "customer" | "vendor" | "admin";

const NAV: Record<RoleKey, NavItem[]> = {
  customer: [
    { href: "/dashboard", label: "Home", icon: Home },
    { href: "/dashboard/events", label: "My Work", icon: Briefcase },
    { href: "/dashboard/activity", label: "My Activity", icon: Activity },
    { href: "/messages", label: "Messages", icon: MessageSquare },
    { href: "/profile", label: "Profile", icon: User },
  ],
  vendor: [
    { href: "/vendor/dashboard", label: "Home", icon: LayoutDashboard },
    { href: "/vendor/my-work", label: "My Work", icon: Briefcase },
    { href: "/vendor/activity", label: "My Activity", icon: Activity },
    { href: "/messages", label: "Messages", icon: MessageSquare },
    { href: "/vendor/profile-builder", label: "Profile", icon: User },
  ],
  admin: [
    { href: "/admin", label: "Home", icon: ShieldCheck },
    { href: "/admin/orders", label: "Orders", icon: Package },
    { href: "/admin/vendors", label: "Vendors", icon: Store },
    { href: "/admin/announcements", label: "Broadcast", icon: Bell },
    { href: "/admin/settings", label: "Settings", icon: Settings },
  ],
};

export function MobileBottomNav({ role }: { role: RoleKey }) {
  const pathname = usePathname() || "/";
  const items = NAV[role] ?? NAV.customer;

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

  return (
    <nav
      aria-label="Main navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-charcoal/10 bg-white/95 backdrop-blur-xl md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto grid min-h-[66px] max-w-xl grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-[66px] min-w-0 flex-col items-center justify-center gap-1 px-1 pt-2 text-center transition-colors ${
                active ? "text-[#B96748]" : "text-[#8A8A83]"
              }`}
            >
              <span
                className={`grid h-8 w-10 place-items-center rounded-xl transition-all ${
                  active ? "bg-[#263A30] text-white shadow-sm" : "bg-transparent text-current"
                }`}
              >
                <Icon
                  className="h-[20px] w-[20px]"
                  strokeWidth={active ? 2.2 : 1.8}
                />
              </span>
              <span
                className={`max-w-full truncate text-[10px] leading-3 ${
                  active ? "font-bold text-[#B96748]" : "font-medium text-[#8A8A83]"
                }`}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
