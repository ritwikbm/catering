"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import {
  Home, Search, Activity, MessageSquare, User, LayoutDashboard,
  Briefcase, Store, ShieldCheck, Package, Bell, type LucideIcon,
} from "lucide-react";

function NavigationPending() {
  const { pending } = useLinkStatus();
  return pending ? <span role="status" aria-label="Loading" className="absolute right-1 top-1 h-2 w-2 animate-pulse rounded-full bg-[#B96748]" /> : null;
}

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
    { href: "/vendor/menu", label: "Menu", icon: Store },
    { href: "/vendor/my-work", label: "My Work", icon: Briefcase },
    { href: "/messages", label: "Messages", icon: MessageSquare },
    { href: "/profile", label: "Profile", icon: User },
  ],
  admin: [
    { href: "/admin", label: "Home", icon: ShieldCheck },
    { href: "/admin/orders.ts", label: "Orders", icon: Package },
    { href: "/admin/verifications", label: "Vendors", icon: Store },
    { href: "/admin/announcements", label: "Broadcast", icon: Bell },
    { href: "/admin/users.ts", label: "Users", icon: User },
  ],
};

export function MobileBottomNav({ role }: { role: RoleKey }) {
  const pathname = usePathname() || "/";
  const items = NAV[role] ?? NAV.customer;
  const isActive = (href: string) => {
    if (pathname === href) return true;
    if (href === "/dashboard" || href === "/vendor/dashboard" || href === "/admin") return false;
    return pathname.startsWith(href + "/");
  };

  return (
    <nav
      aria-label="Main navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#EAE4DB] bg-white/98 shadow-[0_-5px_20px_rgba(38,58,48,0.07)] backdrop-blur-xl md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto grid min-h-[76px] max-w-xl grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              prefetch={item.href === "/messages" ? "auto" : false}
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-[76px] min-w-0 flex-col items-center justify-center gap-1 px-0.5 pt-1 text-center transition-colors ${active ? "text-[#263A30]" : "text-[#827F78]"}`}
            >
              <NavigationPending />
              <span className={`grid h-9 w-12 place-items-center rounded-2xl transition-colors ${active ? "bg-[#EAF0E9]" : "bg-transparent"}`}>
                <Icon className="h-[23px] w-[23px]" strokeWidth={active ? 2.25 : 1.9} />
              </span>
              <span className={`max-w-full whitespace-nowrap text-[11px] leading-4 ${active ? "font-bold" : "font-medium"}`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
