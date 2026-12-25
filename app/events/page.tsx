import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EVENT_TYPES } from "@/lib/vendor-categories";

export default function EventsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-semibold text-forest-deep">Browse by Event Type</h1>
      <p className="mt-1 text-sm text-muted">Find caterers and packages suited to your occasion.</p>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {EVENT_TYPES.map((ev) => (
          <div key={ev.slug} className="flex flex-col justify-between rounded-2xl border border-charcoal/10 bg-white p-6 shadow-card">
            <div>
              <h2 className="text-lg font-semibold text-forest-deep">{ev.name}</h2>
              <p className="mt-2 text-sm text-muted">{ev.description}</p>
            </div>
            <div className="mt-6 flex gap-2">
              <Link href={`/caterers?event=${ev.slug}`} className="flex-1 rounded-xl bg-forest px-3 py-2 text-center text-sm font-medium text-white hover:bg-forest-deep">
                Find Caterers
              </Link>
              <Link href={`/quote?event=${ev.name}`} className="flex-1 rounded-xl border border-forest/20 bg-white px-3 py-2 text-center text-sm font-medium text-forest hover:bg-forest-soft">
                Request Quote
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
