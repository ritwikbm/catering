import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function MinimalLandingPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-4xl flex-col items-center justify-center px-4 py-20 text-center">
      <div className="flex items-center gap-2.5 text-forest">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-forest text-lg font-bold text-white">C</span>
        <span className="text-2xl font-bold tracking-tight text-forest-deep">
          CaterHub <span className="text-terracotta">BD</span>
        </span>
      </div>

      <p className="mt-4 text-xs font-medium uppercase tracking-widest text-terracotta">
        Great Food. Perfect Events. The Right Caterer.
      </p>

      <h1 className="mt-6 text-4xl font-bold leading-tight text-forest-deep md:text-6xl">
        Everything You Need for Your Next Event.
      </h1>

      <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted md:text-lg">
        Discover verified caterers, create custom menus, receive competitive quotations, and organize your event through one platform.
      </p>

      <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
        {user ? (
          <>
            <Link href="/dashboard">
              <Button size="lg">Open Dashboard <ArrowRight className="h-4 w-4" /></Button>
            </Link>
            <Link href="/caterers">
              <Button size="lg" variant="secondary">Explore Caterers</Button>
            </Link>
          </>
        ) : (
          <>
            <Link href="/register">
              <Button size="lg">Create Account <ArrowRight className="h-4 w-4" /></Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="secondary">Login</Button>
            </Link>
          </>
        )}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-2 text-xs text-muted">
        <span className="inline-flex items-center gap-1 rounded-full border border-charcoal/10 bg-white px-3 py-1">
          <ShieldCheck className="h-3.5 w-3.5 text-forest" /> Verified Caterers
        </span>
        <span className="rounded-full border border-charcoal/10 bg-white px-3 py-1">Fixed Packages</span>
        <span className="rounded-full border border-charcoal/10 bg-white px-3 py-1">Custom Menus</span>
        <span className="rounded-full border border-charcoal/10 bg-white px-3 py-1">Public Quotations</span>
        <span className="rounded-full border border-charcoal/10 bg-white px-3 py-1">Multi-Vendor Event Cart</span>
      </div>

      <Link href="/how-it-works" className="mt-10 text-sm font-medium text-forest hover:underline">
        How CaterHub BD works â†’
      </Link>
    </div>
  );
}
