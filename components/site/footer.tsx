import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-charcoal/10 bg-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2 font-semibold text-forest">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-forest text-white">C</span>
            CaterHub BD
          </div>
          <p className="mt-3 text-sm text-muted">
            Great Food. Perfect Events. The Right Caterer. Bangladesh&apos;s trusted catering marketplace.
          </p>
        </div>
        <div>
          <h4 className="font-medium">Discover</h4>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li><Link href="/caterers">Find Caterers</Link></li>
            <li><Link href="/packages">Catering Packages</Link></li>
            <li><Link href="/events">Event Types</Link></li>
            <li><Link href="/how-it-works">How It Works</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-medium">For Caterers</h4>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li><Link href="/become-a-vendor">Become a Vendor</Link></li>
            <li><Link href="/vendor/onboarding">Vendor Onboarding</Link></li>
            <li><Link href="/login">Vendor Login</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-medium">Company</h4>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li><Link href="/quote">Request a Quote</Link></li>
            <li><Link href="/register">Create Account</Link></li>
            <li><Link href="/login">Sign In</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-charcoal/10 py-6 text-center text-xs text-muted">
        Â© {new Date().getFullYear()} CaterHub BD. All rights reserved.
      </div>
    </footer>
  );
}
