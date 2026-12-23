import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/lib/actions/auth";

export async function SiteHeader() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <header className="sticky top-0 z-40 border-b border-charcoal/10 bg-cream/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold text-forest">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-forest text-white">C</span>
          CaterHub <span className="text-terracotta">BD</span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm md:flex">
          <Link href="/caterers" className="hover:text-forest">Explore Catering</Link>
          <Link href="/corporate" className="hover:text-forest">Corporate Catering</Link>
          <Link href="/how-it-works" className="hover:text-forest">How It Works</Link>
          <Link href="/vendor/register" className="hover:text-forest">Become a Vendor</Link>
        </nav>
        <div className="flex items-center gap-2">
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
                <Button size="sm">Get Started</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
