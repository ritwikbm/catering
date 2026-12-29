import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function HowItWorksPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-3 py-6 sm:px-4 sm:py-10">
      <h1 className="text-3xl font-semibold text-forest-deep">How CaterHub BD Works</h1>
      <p className="mt-2 text-muted">Clear, transparent process for both customers and caterers.</p>

      <div className="mt-10 grid gap-8 md:grid-cols-2">
        <div className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-6">
          <h2 className="text-xl font-semibold text-forest-deep">For Customers</h2>
          <ol className="mt-4 space-y-3 text-sm text-muted">
            <li><strong className="text-charcoal">1. Browse freely:</strong> Explore caterers, packages and menus without signing up.</li>
            <li><strong className="text-charcoal">2. Request a quote:</strong> Submit your event details to one or multiple caterers.</li>
            <li><strong className="text-charcoal">3. Compare quotations:</strong> See itemized pricing, per-person cost, validity and terms side by side.</li>
            <li><strong className="text-charcoal">4. Accept & book:</strong> Accepting a quotation creates an order and closes other offers.</li>
            <li><strong className="text-charcoal">5. Pay & track:</strong> Submit payment reference and track fulfilment status.</li>
          </ol>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/caterers"><Button>Find Caterers</Button></Link>
            <Link href="/quote"><Button variant="secondary">Request Quote</Button></Link>
          </div>
        </div>

        <div className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-6">
          <h2 className="text-xl font-semibold text-forest-deep">For Caterers & Food Businesses</h2>
          <ol className="mt-4 space-y-3 text-sm text-muted">
            <li><strong className="text-charcoal">1. Create account:</strong> Choose one of 6 business types.</li>
            <li><strong className="text-charcoal">2. Complete profile:</strong> Add relevant business details, service categories and service areas. Save draft anytime.</li>
            <li><strong className="text-charcoal">3. Submit for verification:</strong> Track status (Draft, Under Review, Action Required, Approved, Rejected, Suspended).</li>
            <li><strong className="text-charcoal">4. Add menu & packages:</strong> Optional â€” can operate via custom quotations too.</li>
            <li><strong className="text-charcoal">5. Respond to RFQs:</strong> Send structured quotations and manage confirmed bookings.</li>
          </ol>
          <div className="mt-6 flex gap-3">
            <Link href="/become-a-vendor"><Button>Become a Vendor</Button></Link>
          </div>
        </div>
      </div>
    </div>
  );
}
