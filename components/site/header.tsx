import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/lib/actions/auth";
import { MobileNav } from "@/components/site/mobile-nav";

export async function SiteHeader() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <header className="sticky top-0 z-40 border-b border-charcoal/10 bg-cream/90 backdrop-blur">
      <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold text-forest">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-forest text-white">C</span>
          CaterHub <span className="text-terracotta">BD</span>
        </Link>

        <nav className="hidden items-center gap-5 text-sm md:flex">
          <Link href="/caterers" className="hover:text-forest">Find Caterers</Link>
          <Link href="/packages" className="hover:text-forest">Packages</Link>
          <Link href="/events" className="hover:text-forest">Events</Link>
          <Link href="/how-it-works" className="hover:text-forest">How It Works</Link>
          <Link href="/become-a-vendor" className="hover:text-forest">For Caterers</Link>
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <Link href="/dashboard">
                <Button variant="ghost" size="sm">Dashboard</Button>
              </Link>
              <form action={signOutAction}>
                <Button variant="secondary" size="sm" type="submit">Sign out</Button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm">Login</Button>
              </Link>
              <Link href="/register">
                <Button size="sm">Sign Up</Button>
              </Link>
            </>
          )}
        </div>

        <MobileNav isLoggedIn={!!user} />
      </div>
    </header>
  );
}
