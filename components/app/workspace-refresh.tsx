"use client";

import { useEffect, useRef, startTransition } from "react";
import { usePathname, useRouter } from "next/navigation";

// Only the user's primary workspace tabs are fully prefetched. Recheck their
// data after entering without hiding already-prefetched content.
const WARM_ROUTES = new Set([
  "/dashboard", "/caterers", "/dashboard/activity", "/vendor/dashboard",
  "/vendor/menu", "/vendor/my-work", "/messages", "/profile",
]);

export function WorkspaceRefresh({ role }: { role: "customer" | "vendor" | "admin" }) {
  const pathname = usePathname();
  const router = useRouter();
  const previous = useRef(pathname);
  const last = useRef(new Map<string, number>());
  useEffect(() => {
    const from = previous.current;
    previous.current = pathname;
    if (role === "admin" || pathname === from || !WARM_ROUTES.has(pathname)) return;
    const interval = pathname === "/messages" ? 1000 : 5000;
    if (Date.now() - (last.current.get(pathname) ?? 0) < interval) return;
    const timer = window.setTimeout(() => {
      last.current.set(pathname, Date.now());
      startTransition(() => router.refresh());
    }, 750);
    return () => window.clearTimeout(timer);
  }, [pathname, role, router]);
  return null;
}
