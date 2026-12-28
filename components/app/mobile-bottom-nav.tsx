
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Search,
  Activity,
  MessageSquare,
  User,
  LayoutDashboard,
  Compass,
  Briefcase,
  Store,
  ShieldCheck,
  Package,
  Bell,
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
    { href: "/caterers", label: "Explore", icon: Search },
    { href: "/dashboard/activity", label: "Activity", icon: Activity },
    { href: "/messages", label: "Messages", icon: MessageSquare },
    { href: "/profile", label: "Profile", icon: User },
  ],

  vendor: [
    { href: "/vendor/dashboard", label: "Home", icon: LayoutDashboard },
    {
      href: "/vendor/register/rfqs",
      label: "Discover",
      icon: Compass,
    },
    { href: "/vendor/my-work", label: "My Work", icon: Briefcase },
    { href: "/messages", label: "Messages", icon: MessageSquare },
    {
      href: "/vendor/profile-builder",
      label: "Profile",
      icon: Store,
    },
  ],

  admin: [
    { href: "/admin", label: "Home", icon: ShieldCheck },
    { href: "/admin/orders.ts", label: "Orders", icon: Package },
    {
      href: "/admin/verifications",
      label: "Vendors",
      icon: Store,
    },
    {
      href: "/admin/announcements",
      label: "Broadcast",
      icon: Bell,
    },
    {
      href: "/admin/users.ts",
      label: "Users",
      icon: User,
    },
  ],
};

export function MobileBottomNav({
  role,
}: {
  role: RoleKey;
}) {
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

    if (
      role === "vendor" &&
      href === "/vendor/profile-builder" &&
      pathname.startsWith("/profile")
    ) {
      return true;
    }

    if (
      role === "vendor" &&
      href === "/vendor/register/rfqs" &&
      pathname.startsWith("/vendor/rfqs/")
    ) {
      return true;
    }

    return pathname.startsWith(href + "/");
  };

  return (
    <nav
      aria-label="Main navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#EAE4DB] bg-white/95 backdrop-blur-xl md:hidden"
      style={{
        paddingBottom: "env(safe-area-inset-bottom)",
      }}
    >
      <div className="mx-auto grid min-h-[62px] max-w-xl grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-[62px] min-w-0 flex-col items-center justify-center gap-1 px-1 pt-2 text-center transition-colors ${
                active ? "text-[#263A30]" : "text-[#969087]"
              }`}
            >
              <span
                className={`grid h-7 w-10 place-items-center rounded-full transition-colors ${
                  active ? "bg-[#EAF0E9]" : "bg-transparent"
                }`}
              >
                <Icon
                  className="h-[19px] w-[19px]"
                  strokeWidth={active ? 2.2 : 1.8}
                />
              </span>

              <span
                className={`max-w-full truncate text-[10px] leading-3 ${
                  active ? "font-bold" : "font-medium"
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
