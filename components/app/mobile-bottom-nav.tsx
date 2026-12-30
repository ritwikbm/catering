"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home, Search, Activity, MessageSquare, User,
  LayoutDashboard, Compass, Briefcase, Store,
  ShieldCheck, Package, Bell, Settings,
  type LucideIcon,
} from "lucide-react";

type NavItem = { href: string; label: string; icon: LucideIcon };
type RoleKey = "customer" | "vendor" | "admin";

const NAV: Record<RoleKey, NavItem[]> = {
  customer: [
    { href: "/dashboard", label: "Home", icon: Home },
    { href: "/caterers", label: "Explore", icon: Search },
    { href: "/dashboard/activity", label: "Activity", icon: Activity },
    { href: "/messages", label: "Messages", icon: MessageSquare },
    { href: "/profile", label: "Profile", icon: User },
  ],
  vendor: [
    { href: "/vendor/dashboard", label: "Home", icon: LayoutDashboard },
    { href: "/vendor/rfqs", label: "Discover", icon: Compass },
    { href: "/vendor/my-work", label: "My Work", icon: Briefcase },
    { href: "/messages", label: "Messages", icon: MessageSquare },
    { href: "/vendor/profile-builder", label: "Business", icon: Store },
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
  const pathname = usePathname();
  const items: NavItem[] = NAV[role] ?? NAV.customer;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 flex border-t border-charcoal/10 bg-white/95 backdrop-blur md:hidden">
      {items.map((it) => {
        const Icon = it.icon;
        const active =
          pathname === it.href ||
          (it.href !== "/dashboard" &&
            it.href !== "/vendor/dashboard" &&
            it.href !== "/admin" &&
            pathname.startsWith(it.href + "/"));

        return (
          <Link
            key={it.href}
            href={it.href}
            className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium ${
              active ? "text-forest" : "text-muted"
            }`}
          >
            <Icon className="h-5 w-5" />
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}