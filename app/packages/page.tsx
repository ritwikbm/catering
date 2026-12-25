import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { formatBDT } from "@/lib/utils";
import { EmptyState } from "@/components/ui/empty-state";

export const dynamic = "force-dynamic";

export default async function PackagesPage({
  searchParams,
}: {
  searchParams?: { q?: string; max_price?: string };
}) {
  const supabase = createClient();
  const q = (searchParams?.q ?? "").trim();
  const maxPrice = Number(searchParams?.max_price ?? "");

  let query = supabase
    .from("catering_packages")
    .select(
      "id, vendor_id, name, description, price, pricing_model, min_guests, max_guests, service_type, delivery_charge, includes, vendors(id, business_name, slug, status, city, district, business_type)"
    )
    .eq("is_available", true)
    .order("price", { ascending: true });

  if (q) query = query.ilike("name", `%${q}%`);

  const { data } = await query;
  let packages = (data ?? []).filter((p) => {
    const v = p.vendors as { status?: string } | null;
    return v?.status === "verified";
  });

  if (Number.isFinite(maxPrice) && maxPrice > 0) {
    packages = packages.filter((p) => Number(p.price) <= maxPrice);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-semibold text-forest-deep">
        Catering Packages
      </h1>
      <p className="mt-1 text-sm text-muted">
        Fixed menus and per-person packages from verified caterers.
      </p>

      <form className="mt-6 flex flex-col gap-2 rounded-2xl border border-charcoal/10 bg-white p-3 shadow-card md:flex-row">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search package name (e.g. Buffet, Kacchi)"
          className="h-10 flex-1 rounded-xl border border-charcoal/15 px-3 text-sm"
        />
        <input
          name="max_price"
          type="number"
          defaultValue={searchParams?.max_price ?? ""}
          placeholder="Max price per person/pack"
          className="h-10 rounded-xl border border-charcoal/15 px-3 text-sm md:w-56"
        />
        <Button type="submit">Filter</Button>
      </form>

      {packages.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="No packages found"
            description="Try adjusting your filter or request a custom quote from caterers."
            actionLabel="Request Custom Quote"
            actionHref="/quote"
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {packages.map((p) => {
            const vendor = p.vendors as {
              id?: string | number;
              business_name?: string;
              slug?: string;
              city?: string;
              district?: string;
            } | null;

            const includes = Array.isArray(p.includes)
              ? (p.includes as string[])
              : [];

            const vendorParam =
              (p as any).vendor_id ??
              (p as any).vendorId ??
              vendor?.id ??
              vendor?.slug ??
              "";

            return (
              <div
                key={p.id}
                className="flex flex-col justify-between rounded-2xl border border-charcoal/10 bg-white p-6 shadow-card"
              >
                <div>
                  <p className="text-xs text-muted">
                    {vendor?.business_name} • {vendor?.city}
                  </p>
                  <h2 className="mt-1 text-lg font-semibold text-forest-deep">
                    {p.name}
                  </h2>
                  <p className="mt-1 text-sm text-muted">{p.description}</p>
                  <p className="mt-3 text-xl font-semibold text-forest">
                    {formatBDT(Number(p.price))}
                    <span className="text-xs font-normal text-muted">
                      {p.pricing_model === "per_person"
                        ? " / person"
                        : " / package"}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Min guests: {p.min_guests}
                    {p.max_guests ? `–${p.max_guests}` : "+"}
                  </p>
                  {includes.length > 0 && (
                    <ul className="mt-3 space-y-1 text-xs text-muted">
                      {includes.slice(0, 4).map((inc, i) => (
                        <li key={i}>• {inc}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="mt-5 flex gap-2">
                  {vendor?.slug && (
                    <Link
                      href={`/caterers/${vendor.slug}`}
                      className="flex-1"
                    >
                      <Button variant="secondary" className="w-full">
                        View Caterer
                      </Button>
                    </Link>
                  )}
<<<<<<< HEAD

                  <Link
                    href={`/quote?vendor=${vendorParam}`}
                    className="flex-1"
                  >
=======
                  <Link href={`/quote?vendor=${p.vendor_id}`} className="flex-1">
>>>>>>> parent of 8484c7e (hui)
                    <Button className="w-full">Get Quote</Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
