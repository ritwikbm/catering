import Link from "next/link";
import { Search, MapPin, Clock, Users, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatBDT } from "@/lib/utils";
import { VENDOR_BUSINESS_TYPES, getBusinessTypeLabel } from "@/lib/vendor-categories";
import { EmptyState } from "@/components/ui/empty-state";

export const dynamic = "force-dynamic";

type Pkg = { price: number; pricing_model: string; min_guests: number };
type VendorRow = {
  id: string;
  business_name: string;
  slug: string;
  tagline: string | null;
  description: string | null;
  city: string;
  district: string;
  business_type: string;
  service_categories: string[] | null;
  min_order_quantity: number;
  lead_time_hours: number;
  is_featured: boolean;
  catering_packages: Pkg[] | null;
  menu_items: { id: string; name: string; categories?: { slug?: string; name?: string } | null }[] | null;
};

export default async function CaterersPage({
  searchParams: input,
}: {
  searchParams?: Promise<{
    q?: string;
    category?: string;
    event?: string;
    business_type?: string;
    city?: string;
    max_price?: string;
    min_guests?: string;
    sort?: string;
  }>;
}) {
  const searchParams = await input;
  const supabase = await createClient();
  const q = (searchParams?.q ?? "").replace(/[,()]/g, " ").trim();
  const category = searchParams?.category ?? "";
  const event = searchParams?.event ?? "";
  const businessType = searchParams?.business_type ?? "";
  const city = searchParams?.city ?? "";
  const maxPrice = Number(searchParams?.max_price ?? "");
  const minGuests = Number(searchParams?.min_guests ?? "");
  const sort = searchParams?.sort ?? "recommended";

  const categoriesQuery = supabase
    .from("categories")
    .select("id, name, slug")
    .eq("is_active", true)
    .order("sort_order");

  let query = supabase
    .from("vendors")
    .select(`
      id, business_name, slug, tagline, description, city, district, business_type,
      service_categories, min_order_quantity, lead_time_hours, is_featured,
      catering_packages(price, pricing_model, min_guests),
      menu_items(id, name, categories(slug, name))
    `)
    .eq("status", "verified")
    .order("is_featured", { ascending: false })
    .order("business_name");

  if (q) {
    query = query.or(
      `business_name.ilike.%${q}%,tagline.ilike.%${q}%,description.ilike.%${q}%,city.ilike.%${q}%,district.ilike.%${q}%`
    );
  }
  if (city) query = query.ilike("city", `%${city}%`);
  if (businessType) query = query.eq("business_type", businessType);

  const [{ data: categories }, { data }] = await Promise.all([categoriesQuery, query]);
  let vendors = (data ?? []) as VendorRow[];

  if (category) {
    vendors = vendors.filter((v) =>
      (v.menu_items ?? []).some((mi) => mi.categories?.slug === category)
    );
  }

  if (event) {
    const eventMap: Record<string, string> = {
      wedding: "Wedding",
      corporate: "Corporate",
      birthday: "Birthday",
      buffet: "Buffet",
      home: "Home",
      iftar: "Ramadan",
      conference: "Institutional",
      religious: "Religious",
    };
    const keyword = eventMap[event] ?? event;
    vendors = vendors.filter(
      (v) =>
        (v.service_categories ?? []).some((sc) => sc.toLowerCase().includes(keyword.toLowerCase())) ||
        (v.business_name + " " + (v.tagline ?? "") + " " + (v.description ?? ""))
          .toLowerCase()
          .includes(event.toLowerCase())
    );
  }

  if (Number.isFinite(minGuests) && minGuests > 0) {
    vendors = vendors.filter((v) => {
      const pkgs = v.catering_packages ?? [];
      if (pkgs.length === 0) return v.min_order_quantity <= minGuests;
      return pkgs.some((p) => p.min_guests <= minGuests);
    });
  }

  if (Number.isFinite(maxPrice) && maxPrice > 0) {
    vendors = vendors.filter((v) => {
      const pkgs = v.catering_packages ?? [];
      if (pkgs.length === 0) return true;
      return pkgs.some((p) => Number(p.price) <= maxPrice);
    });
  }

  if (sort === "price_low" || sort === "name") {
    vendors = [...vendors].sort((a, b) => {
      if (sort === "name") return a.business_name.localeCompare(b.business_name);
      const priceA = Math.min(...(a.catering_packages ?? [{ price: Number.MAX_SAFE_INTEGER }]).map((p) => Number(p.price)));
      const priceB = Math.min(...(b.catering_packages ?? [{ price: Number.MAX_SAFE_INTEGER }]).map((p) => Number(p.price)));
      return priceA - priceB;
    });
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-3 py-6 sm:px-4 sm:py-10">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-forest-deep sm:text-3xl">Find Caterers</h1>
          <p className="mt-1 text-sm text-muted">
            Browse verified catering partners across Bangladesh without signing in.
          </p>
        </div>
        <Link href="/quote" className="w-full md:w-auto">
          <Button variant="accent" className="min-h-11 w-full md:w-auto">Request a Custom Quote</Button>
        </Link>
      </div>

      <form className="mt-5 space-y-3 rounded-2xl border border-charcoal/10 bg-white p-3 shadow-card sm:mt-6 sm:p-4">
        <div className="flex flex-col gap-2 md:flex-row">
          <div className="flex flex-1 items-center gap-2 rounded-xl border border-charcoal/15 px-3">
            <Search className="h-4 w-4 text-muted" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Search by business name, cuisine, area..."
              className="h-11 w-full min-w-0 bg-transparent text-sm outline-none"
            />
          </div>
          <select name="business_type" defaultValue={businessType} className="h-11 w-full min-w-0 rounded-xl border border-charcoal/15 bg-white px-3 text-sm">
            <option value="">All Vendor Types</option>
            {VENDOR_BUSINESS_TYPES.map((t) => (
              <option key={t.id} value={t.id}>{t.label}</option>
            ))}
          </select>
          <select name="category" defaultValue={category} className="h-11 w-full min-w-0 rounded-xl border border-charcoal/15 bg-white px-3 text-sm">
            <option value="">All Categories</option>
            {(categories ?? []).map((c) => (
              <option key={c.id} value={c.slug}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <span className="col-span-2 inline-flex items-center gap-1 text-xs text-muted sm:col-span-1">
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filters:
          </span>
          <input name="city" defaultValue={city} placeholder="City" className="col-span-2 h-11 min-w-0 rounded-xl border border-charcoal/15 px-3 text-sm sm:col-span-1 sm:h-9 sm:w-36 sm:text-xs" />
          <input name="min_guests" type="number" defaultValue={searchParams?.min_guests ?? ""} placeholder="Minimum guests" className="h-11 min-w-0 rounded-xl border border-charcoal/15 px-3 text-sm sm:h-9 sm:w-36 sm:text-xs" />
          <input name="max_price" type="number" defaultValue={searchParams?.max_price ?? ""} placeholder="Max price/person" className="h-11 min-w-0 rounded-xl border border-charcoal/15 px-3 text-sm sm:h-9 sm:w-40 sm:text-xs" />
          <select name="sort" defaultValue={sort} className="h-11 min-w-0 rounded-xl border border-charcoal/15 bg-white px-3 text-sm sm:h-9 sm:text-xs">
            <option value="recommended">Recommended</option>
            <option value="price_low">Lowest Price</option>
            <option value="name">Business Name (A-Z)</option>
          </select>
          <Button type="submit" size="sm" className="col-span-2 min-h-11 w-full sm:col-span-1 sm:w-auto">Apply Filters</Button>
          <Link href="/caterers" className="col-span-2 py-2 text-center text-xs text-muted underline sm:col-span-1 sm:py-0">Reset filters</Link>
        </div>
      </form>

      <p className="mt-4 text-sm text-muted">{vendors.length} caterer(s) found</p>

      {vendors.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No verified caterers match your filters"
            description="Try clearing some filters or submit a custom quote request so caterers can respond."
            actionLabel="Request Custom Quote"
            actionHref="/quote"
          />
        </div>
      ) : (
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          {vendors.map((v) => {
            const minPkg = (v.catering_packages ?? []).reduce<number | null>((min, p) => {
              const val = Number(p.price);
              return min === null || val < min ? val : min;
            }, null);

            return (
              <div key={v.id} className="flex min-w-0 flex-col justify-between rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-6">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="min-w-0 break-words text-base font-semibold text-forest-deep sm:text-lg">{v.business_name}</h2>
                    <Badge variant="default"><ShieldCheck className="h-3 w-3" /> Verified</Badge>
                    <Badge variant="outline">{getBusinessTypeLabel(v.business_type)}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted">{v.tagline ?? v.description ?? "Catering services"}</p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {(v.service_categories ?? []).slice(0, 3).map((sc) => (
                      <span key={sc} className="rounded-full bg-cream px-2.5 py-0.5 text-xs text-muted">{sc}</span>
                    ))}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted">
                    <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {v.city}, {v.district}</span>
                    <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> Min order: {v.min_order_quantity}</span>
                    <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> Lead time: {v.lead_time_hours}h</span>
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-3 border-t border-charcoal/10 pt-4 sm:mt-6 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs text-muted">Starting from</p>
                    <p className="font-semibold text-forest">
                      {minPkg !== null ? formatBDT(minPkg) : "Custom quote"}
                    </p>
                  </div>
                  <div className="grid w-full grid-cols-2 gap-2 sm:w-auto">
                    <Link prefetch={false} href={`/caterers/${v.slug}`}>
                      <Button variant="secondary" size="sm" className="min-h-11 w-full">View Profile</Button>
                    </Link>
                    <Link href={`/quote?vendor=${v.id}`}>
                      <Button size="sm" className="min-h-11 w-full">Get Quote</Button>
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
