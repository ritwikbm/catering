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
            Trusted catering partners for office lunches, celebrations and corporate events across Bangladesh.
          </p>
        </div>
        <div>
          <h4 className="font-medium">Marketplace</h4>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li><Link href="/caterers">Explore Catering</Link></li>
            <li><Link href="/corporate">Corporate Catering</Link></li>
            <li><Link href="/how-it-works">How It Works</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-medium">Vendors</h4>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li><Link href="/vendor/register">Become a Vendor</Link></li>
            <li><Link href="/vendor/login">Vendor Login</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-medium">Legal</h4>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li><Link href="/terms">Terms of Service</Link></li>
            <li><Link href="/privacy">Privacy Policy</Link></li>
            <li><Link href="/refund-policy">Refund Policy</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-charcoal/10 py-6 text-center text-xs text-muted">
        © {new Date().getFullYear()} CaterHub BD. All rights reserved.
      </div>
    </footer>
  );
}
