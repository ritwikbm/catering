import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { formatBDT } from "@/lib/utils";
import { EmptyState } from "@/components/ui/empty-state";

export const dynamic = "force-dynamic";

export default async function PackagesPage({ searchParams }: { searchParams?: any }) {
  const sp = (await Promise.resolve(searchParams)) || {};
  const q = String(sp?.q || "").trim();
  const maxPrice = Number(sp?.max_price || "");

  const supabase: any = await createClient();
  let query = supabase
    .from("catering_packages")
    .select("id, name, description, price, pricing_model, min_guests, max_guests, delivery_charge, includes, image_url, package_code, vendors(business_name, slug, status, city, district)")
    .eq("is_available", true)
    .order("price", { ascending: true });
  if (q) query = query.ilike("name", `%${q}%`);

  const { data } = await query;
  let packages: any[] = ((data ?? []) as any[]).filter((p) => {
    const v = p.vendors as { status?: string } | null;
    return v?.status === "verified";
  });
  if (Number.isFinite(maxPrice) && maxPrice > 0) {
    packages = packages.filter((p) => Number(p.price) <= maxPrice);
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-3 py-5 sm:px-4 sm:py-8">
      <h1 className="text-2xl font-semibold text-forest-deep sm:text-3xl">Catering Packages</h1>
      <p className="mt-1 text-sm text-muted">Fixed menus and per-person packages — order directly, no event needed.</p>

      <form className="mt-6 flex flex-col gap-2 rounded-2xl border border-charcoal/10 bg-white p-3 shadow-card md:flex-row">
        <input name="q" defaultValue={q} placeholder="Search package name (e.g. Buffet, Kacchi)"
          className="h-11 w-full min-w-0 flex-1 rounded-xl border border-charcoal/15 px-3 text-sm" />
        <input name="max_price" type="number" defaultValue={sp?.max_price ?? ""} placeholder="Max price"
          className="h-11 w-full min-w-0 rounded-xl border border-charcoal/15 px-3 text-sm md:w-56" />
        <Button type="submit">Filter</Button>
      </form>

      {packages.length === 0 ? (
        <div className="mt-8">
          <EmptyState title="No packages found" description="Try adjusting your filter or request a custom quote." actionLabel="Request Custom Quote" actionHref="/quote" />
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {packages.map((p) => {
            const vendor = p.vendors as { business_name?: string; slug?: string; city?: string } | null;
            const includes: string[] = Array.isArray(p.includes) ? p.includes : [];
            return (
              <div key={p.id} className="flex flex-col justify-between overflow-hidden rounded-2xl border border-charcoal/10 bg-white shadow-card">
                {p.image_url && (
                  <img src={p.image_url} alt={p.name} className="h-40 w-full object-cover" />
                )}
                <div className="flex flex-1 flex-col justify-between p-4 sm:p-6">
                  <div>
                    <p className="text-xs text-muted">{vendor?.business_name} • {vendor?.city}</p>
                    <h2 className="mt-1 text-lg font-semibold text-forest-deep">{p.name}</h2>
                    <p className="mt-1 text-sm text-muted line-clamp-2">{p.description}</p>
                    <p className="mt-3 text-xl font-semibold text-forest">
                      {formatBDT(Number(p.price))}
                      <span className="text-xs font-normal text-muted">
                        {p.pricing_model === "per_person" ? " / person" : " / package"}
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Min guests: {p.min_guests}{p.max_guests ? `–${p.max_guests}` : "+"}
                    </p>
                    {p.package_code && (
                      <p className="mt-1 font-mono text-[10px] text-muted">Code: {p.package_code}</p>
                    )}
                    {includes.length > 0 && (
                      <ul className="mt-3 space-y-1 text-xs text-muted">
                        {includes.slice(0, 3).map((inc, i) => <li key={i}>• {inc}</li>)}
                      </ul>
                    )}
                  </div>
                  <div className="mt-5 flex gap-2">
                    <Link href={`/packages/${p.id}`} className="flex-1">
                      <Button className="w-full">View & Order</Button>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}