import Link from "next/link";
import { ShieldCheck, CheckCircle2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VENDOR_BUSINESS_TYPES } from "@/lib/vendor-categories";

export default function BecomeAVendorPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="max-w-3xl">
        <span className="inline-flex items-center gap-2 rounded-full bg-forest-soft px-3 py-1 text-xs font-medium text-forest">
          <ShieldCheck className="h-3.5 w-3.5" /> Vendor Onboarding
        </span>
        <h1 className="mt-4 text-3xl font-bold text-forest-deep md:text-5xl">
          Grow your catering business with CaterHub BD
        </h1>
        <p className="mt-4 text-lg text-muted">
          Receive qualified customer enquiries, send custom quotations, manage bookings, and showcase your menu to customers across Bangladesh.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/vendor/onboarding">
            <Button size="lg">Start Selling on CaterHub BD <ArrowRight className="h-4 w-4" /></Button>
          </Link>
          <Link href="/how-it-works">
            <Button size="lg" variant="secondary">See How It Works</Button>
          </Link>
        </div>
      </div>

      <section className="mt-14">
        <h2 className="text-2xl font-semibold text-forest-deep">Who can join?</h2>
        <p className="mt-1 text-sm text-muted">Choose the business type that matches you â€” the onboarding form adapts accordingly.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {VENDOR_BUSINESS_TYPES.map((t) => (
            <div key={t.id} className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
              <h3 className="font-semibold text-forest-deep">{t.label}</h3>
              <p className="mt-2 text-sm text-muted">{t.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-14 grid gap-6 rounded-3xl bg-forest-deep p-8 text-white md:grid-cols-3 md:p-10">
        {[
          { title: "1. Create Account", text: "Register and pick your business type." },
          { title: "2. Complete Onboarding", text: "Fill dynamic details, service areas, portfolio & verification info. Save draft anytime." },
          { title: "3. Get Verified & Listed", text: "Admin reviews your application. Approved profiles appear in Find Caterers." },
        ].map((s) => (
          <div key={s.title}>
            <h3 className="font-semibold">{s.title}</h3>
            <p className="mt-2 text-sm text-white/80">{s.text}</p>
          </div>
        ))}
      </section>

      <section className="mt-12 rounded-2xl border border-charcoal/10 bg-white p-6">
        <h2 className="font-semibold text-forest-deep">What you can do after approval</h2>
        <ul className="mt-4 grid gap-2 text-sm text-muted sm:grid-cols-2">
          {[
            "Receive customer quotation requests",
            "Send structured quotations with revisions",
            "Publish menu items and catering packages",
            "Configure service areas and delivery charges",
            "Manage active bookings and fulfilment",
            "Build reputation with verified reviews",
          ].map((item) => (
            <li key={item} className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-forest" /> {item}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
