import Link from "next/link";
import { Search, ShieldCheck, Clock, Users, Building2, ChefHat, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";

export const revalidate = 300;

export default async function HomePage() {
  const supabase = createClient();
  const { data: categories } = await supabase
    .from("categories")
    .select("id, name, slug, description, icon")
    .eq("is_active", true)
    .order("sort_order");

  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-b from-forest-soft to-cream">
        <div className="mx-auto max-w-6xl px-4 py-20 md:py-28">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-medium text-forest shadow-card">
              <ShieldCheck className="h-3.5 w-3.5" /> Verified catering partners
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-tight text-forest-deep md:text-6xl">
              Great Food. Perfect Events. <span className="text-terracotta">The Right Caterer.</span>
            </h1>
            <p className="mt-5 text-lg text-muted">
              Discover trusted catering partners for office lunches, celebrations, corporate events and everything in between.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/caterers">
                <Button size="lg">
                  Explore Caterers <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/quote">
                <Button size="lg" variant="secondary">Request a Custom Quote</Button>
              </Link>
            </div>

            <form action="/caterers" className="mt-10 flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-card sm:flex-row">
              <div className="flex flex-1 items-center gap-2 px-3">
                <Search className="h-4 w-4 text-muted" />
                <input
                  name="q"
                  placeholder="Search caterers, cuisines or event types"
                  className="h-11 w-full bg-transparent text-sm outline-none"
                  aria-label="Search caterers"
                />
              </div>
              <Button type="submit" className="sm:w-auto">Search</Button>
            </form>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-2xl font-semibold text-forest-deep md:text-3xl">Catering categories</h2>
        <p className="mt-1 text-sm text-muted">Find the right partner for your occasion.</p>

        {categories && categories.length > 0 ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/caterers?category=${c.slug}`}
                className="group rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:border-forest/30"
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-forest-soft text-forest">
                    <ChefHat className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-medium">{c.name}</h3>
                    <p className="text-sm text-muted">{c.description}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-charcoal/15 bg-white p-10 text-center text-sm text-muted">
            Categories will appear here once seeded in Supabase.
          </div>
        )}
      </section>

      <section className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-2xl font-semibold text-forest-deep md:text-3xl">How CaterHub works</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-4">
            {[
              { icon: Search, title: "1. Discover", text: "Browse verified caterers by location, cuisine and event type." },
              { icon: Users, title: "2. Request", text: "Submit your requirements and receive competitive quotations." },
              { icon: Clock, title: "3. Compare", text: "Compare offers side by side on price, menu and reviews." },
              { icon: ShieldCheck, title: "4. Book", text: "Accept your chosen quote and confirm your booking securely." },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl border border-charcoal/10 p-6">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-forest-soft text-forest">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-medium">{title}</h3>
                <p className="mt-1 text-sm text-muted">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid items-center gap-8 rounded-3xl bg-forest-deep p-8 text-white md:grid-cols-2 md:p-12">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium">
              <Building2 className="h-3.5 w-3.5" /> Corporate catering
            </span>
            <h2 className="mt-4 text-2xl font-semibold md:text-3xl">
              Reliable meal programs for your team
            </h2>
            <p className="mt-3 text-white/80">
              Daily lunches, training sessions, conferences and annual events — managed through one corporate account with centralized billing.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/corporate/register">
                <Button variant="accent">Open a corporate account</Button>
              </Link>
            </div>
          </div>
          <ul className="space-y-3 text-sm text-white/90">
            {[
              "Bulk quotations from multiple caterers",
              "Recurring meal schedules",
              "Centralized invoicing and purchase orders",
              "Dedicated account management",
            ].map((t) => (
              <li key={t} className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 text-terracotta" /> {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="rounded-3xl border border-charcoal/10 bg-white p-8 shadow-card md:p-12">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="text-2xl font-semibold text-forest-deep">Are you a caterer?</h2>
              <p className="mt-2 text-muted">
                Reach new customers, receive qualified enquiries and manage your bookings from one dashboard.
              </p>
            </div>
            <Link href="/vendor/register">
              <Button size="lg">
                Become a Vendor <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
