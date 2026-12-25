import Link from "next/link";
import { Search, LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { signOutAction } from "@/lib/actions/auth";
import { SidebarNav } from "@/components/app/sidebar-nav";
import { Button } from "@/components/ui/button";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col bg-cream">
        <header className="sticky top-0 z-40 border-b border-charcoal/10 bg-cream/90 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2 font-semibold text-forest">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-forest text-white">C</span>
              CaterHub <span className="text-terracotta">BD</span>
            </Link>
            <div className="flex items-center gap-2">
              <Link href="/how-it-works" className="hidden px-3 text-sm text-muted hover:text-forest sm:inline">
                How it works
              </Link>
              <Link href="/login"><Button variant="ghost" size="sm">Login</Button></Link>
              <Link href="/register"><Button size="sm">Create Account</Button></Link>
            </div>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-charcoal/10 bg-white py-6 text-center text-xs text-muted">
          Â© {new Date().getFullYear()} CaterHub BD â€” Great Food. Perfect Events. The Right Caterer.
        </footer>
      </div>
    );
  }

  const [{ data: profile }, { data: roles }, { data: vendorMember }] = await Promise.all([
    supabase.from("profiles").select("full_name, contact_verified").eq("id", user.id).single(),
    supabase.from("user_roles").select("role").eq("user_id", user.id),
    supabase.from("vendor_members").select("vendor_id, vendors(business_name)").eq("user_id", user.id).eq("is_active", true).maybeSingle(),
  ]);

  const roleList = (roles ?? []).map((r) => r.role as string);
  const role: "customer" | "vendor" | "admin" = roleList.includes("admin")
    ? "admin"
    : vendorMember
    ? "vendor"
    : "customer";

  const userName = (profile?.full_name as string | undefined) || user.email || "User";
  const vendorName = (vendorMember as { vendors?: { business_name?: string } } | null)?.vendors?.business_name;

  return (
    <div className="flex min-h-screen bg-cream">
      <SidebarNav role={role} userName={vendorName || userName} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 hidden h-16 items-center justify-between border-b border-charcoal/10 bg-white/90 px-6 backdrop-blur md:flex">
          <form action="/caterers" className="flex w-72 items-center gap-2 rounded-xl border border-charcoal/15 bg-cream/50 px-3">
            <Search className="h-4 w-4 text-muted" />
            <input name="q" placeholder="Search caterers, packages, cuisines..." className="h-9 w-full bg-transparent text-sm outline-none" />
          </form>
          <div className="flex items-center gap-3">
            <Link href="/notifications" className="rounded-xl px-3 py-1.5 text-sm text-muted hover:bg-forest-soft hover:text-forest">
              Notifications
            </Link>
            <Link href="/profile" className="rounded-xl px-3 py-1.5 text-sm font-medium text-forest-deep hover:bg-forest-soft">
              {userName}
            </Link>
            <form action={signOutAction}>
              <Button variant="secondary" size="sm" type="submit">
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </Button>
            </form>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
