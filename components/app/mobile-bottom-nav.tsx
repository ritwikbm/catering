"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home, Search, Bell, User, LayoutDashboard, Compass, Briefcase, Store,
  ShieldCheck, Package, Settings, Plus, type LucideIcon,
} from "lucide-react";

type NavItem = { href: string; label: string; icon: LucideIcon; center?: boolean };
type RoleKey = "customer" | "vendor" | "admin";

const NAV: Record<RoleKey, NavItem[]> = {
  customer: [
    { href: "/dashboard", label: "Home", icon: Home },
    { href: "/caterers", label: "Explore", icon: Search },
    { href: "/quote", label: "", icon: Plus, center: true },
    { href: "/notifications", label: "Notifications", icon: Bell },
    { href: "/profile", label: "Profile", icon: User },
  ],
  vendor: [
    { href: "/vendor/dashboard", label: "Home", icon: LayoutDashboard },
    { href: "/vendor/rfqs", label: "Discover", icon: Compass },
    { href: "/vendor/my-work", label: "My Work", icon: Briefcase },
    { href: "/messages", label: "Messages", icon: Store },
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
  const items = NAV[role] ?? NAV.customer;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-end justify-around border-t border-charcoal/10 bg-white/95 pb-1 pt-1 backdrop-blur md:hidden">
      {items.map((it) => {
        const Icon = it.icon;
        const active = pathname === it.href || pathname.startsWith(it.href + "/");

        if (it.center) {
          return (
            <Link key={it.href} href={it.href}
              className="-mt-5 grid h-12 w-12 place-items-center rounded-full bg-terracotta text-white shadow-lg">
              <Icon className="h-6 w-6" />
            </Link>
          );
        }

        return (
          <Link key={it.href} href={it.href}
            className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-medium ${
              active ? "text-terracotta" : "text-muted"
            }`}>
            <Icon className="h-5 w-5" />
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}