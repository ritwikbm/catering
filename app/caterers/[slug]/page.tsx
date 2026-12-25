import Link from "next/link";
import { notFound } from "next/navigation";
import {
  MapPin,
  Clock,
  Users,
  ShieldCheck,
  CheckCircle2,
  Star,
  UtensilsCrossed,
  FileText,
  Image as ImageIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatBDT } from "@/lib/utils";
import { getBusinessTypeLabel } from "@/lib/vendor-categories";
import { MenuOrderBuilder } from "@/components/vendor/menu-order-builder";

export const dynamic = "force-dynamic";

export default async function VendorProfilePage({
  params,
}: {
  params: { slug: string };
}) {
  const supabase = createClient();

  const { data: vendor } = await supabase
    .from("vendors")
    .select("*")
    .eq("slug", params.slug)
    .maybeSingle();

  if (!vendor) notFound();

  const v = vendor as any;

  const [{ data: packages }, { data: menuItems }, { data: areas }, { data: reviewsData }] =
    await Promise.all([
      supabase
        .from("catering_packages")
        .select("*")
        .eq("vendor_id", vendor.id)
        .eq("is_available", true),
      supabase
        .from("menu_items")
        .select("*, categories(name)")
        .eq("vendor_id", vendor.id)
        .eq("is_available", true),
      supabase
        .from("vendor_service_areas")
        .select("*")
        .eq("vendor_id", vendor.id)
        .eq("is_active", true),
      supabase
        .from("reviews")
        .select("rating, created_at")
        .eq("vendor_id", vendor.id),
    ]);

  const reviews = reviewsData ?? [];
  const reviewCount = reviews.length;
  const avgRating =
    reviewCount > 0
      ? reviews.reduce((sum: number, r: any) => sum + Number(r.rating || 0), 0) / reviewCount
      : 0;

  const gallery: string[] = Array.isArray(v.gallery_urls)
    ? v.gallery_urls
    : Array.isArray(v.portfolio_urls)
    ? v.portfolio_urls
    : [];

  const isVerified = vendor.status === "verified";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      {/* Cover & Identity Header */}
      <div className="overflow-hidden rounded-3xl border border-charcoal/10 bg-white shadow-card">
        <div className="relative h-44 w-full bg-forest-soft md:h-56">
          {v.cover_url ? (
            <img
              src={v.cover_url}
              alt={`${vendor.business_name} cover`}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-r from-forest/90 to-forest-deep text-white">
              <UtensilsCrossed className="h-10 w-10 opacity-60" />
            </div>
          )}
        </div>

        <div className="relative px-6 pb-6 md:px-8">
          <div className="-mt-12 flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-end gap-4">
              {v.logo_url ? (
                <img
                  src={v.logo_url}
                  alt={`${vendor.business_name} logo`}
                  className="h-24 w-24 rounded-2xl border-4 border-white bg-white object-cover shadow-md"
                />
              ) : (
                <div className="grid h-24 w-24 place-items-center rounded-2xl border-4 border-white bg-forest text-2xl font-bold text-white shadow-md">
                  {String(vendor.business_name || "V").charAt(0).toUpperCase()}
                </div>
              )}
              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold text-forest-deep md:text-3xl">
                    {vendor.business_name}
                  </h1>
                  {isVerified && (
                    <Badge variant="success">
                      <ShieldCheck className="h-3.5 w-3.5" /> Verified
                    </Badge>
                  )}
                  <Badge variant="outline">
                    {getBusinessTypeLabel(vendor.business_type)}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-muted">
                  {vendor.tagline || vendor.description || "Professional catering services"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pb-1">
              <Link href={`/quote?vendor=${vendor.id}`}>
                <Button size="lg" variant="secondary">
                  <FileText className="mr-2 h-4 w-4" /> Request Custom Quote
                </Button>
              </Link>
            </div>
          </div>

          {/* Meta info */}
          <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-charcoal/10 pt-4 text-sm text-muted">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-4 w-4" /> {vendor.city}, {vendor.district}
            </span>
            {vendor.min_order_quantity ? (
              <span className="inline-flex items-center gap-1">
                <Users className="h-4 w-4" /> Min order: {vendor.min_order_quantity}
              </span>
            ) : null}
            {vendor.lead_time_hours ? (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-4 w-4" /> Lead time: {vendor.lead_time_hours}h
              </span>
            ) : null}
            {v.years_experience ? (
              <span>{v.years_experience}+ years experience</span>
            ) : null}
            <span className="inline-flex items-center gap-1 text-amber-600">
              <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
              {reviewCount > 0 ? (
                <>
                  {avgRating.toFixed(1)} ({reviewCount} review{reviewCount > 1 ? "s" : ""})
                </>
              ) : (
                "No reviews yet"
              )}
            </span>
          </div>

          {vendor.description && (
            <p className="mt-4 text-sm leading-relaxed text-charcoal">
              {vendor.description}
            </p>
          )}

          {Array.isArray(vendor.service_categories) &&
            vendor.service_categories.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {vendor.service_categories.map((sc: string) => (
                  <span
                    key={sc}
                    className="rounded-full bg-forest-soft px-3 py-1 text-xs font-medium text-forest"
                  >
                    {sc}
                  </span>
                ))}
              </div>
            )}

          {areas && areas.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted">
                Service areas
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {areas.map((a: any) => (
                  <span
                    key={a.id}
                    className="rounded-full border border-charcoal/15 px-3 py-1 text-xs text-muted"
                  >
                    {a.area ? `${a.area}, ` : ""}
                    {a.city}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Food & Event Gallery */}
      {gallery.length > 0 && (
        <section className="mt-10">
          <h2 className="flex items-center gap-2 text-2xl font-semibold text-forest-deep">
            <ImageIcon className="h-5 w-5" /> Food & Event Gallery
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            {gallery.slice(0, 8).map((url: string, i: number) => (
              <img
                key={i}
                src={url}
                alt={`Gallery ${i + 1}`}
                className="h-36 w-full rounded-2xl border border-charcoal/10 object-cover shadow-sm"
              />
            ))}
          </div>
        </section>
      )}

      {/* Packages */}
      <section className="mt-12">
        <h2 className="text-2xl font-semibold text-forest-deep">
          Catering Packages
        </h2>
        {!packages || packages.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            No fixed packages listed yet — request a custom quote tailored to your event.
          </p>
        ) : (
          <div className="mt-4 grid gap-6 md:grid-cols-2">
            {packages.map((p: any) => (
              <div
                key={p.id}
                className="flex flex-col justify-between rounded-2xl border border-charcoal/10 bg-white p-6 shadow-card"
              >
                <div>
                  <h3 className="text-lg font-semibold text-forest-deep">
                    {p.name}
                  </h3>
                  <p className="mt-1 text-sm text-muted">{p.description}</p>
                  <p className="mt-3 text-xl font-semibold text-forest">
                    {formatBDT(Number(p.price))}
                    <span className="text-sm font-normal text-muted">
                      {p.pricing_model === "per_person"
                        ? " / person"
                        : " / package"}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Guests: {p.min_guests}
                    {p.max_guests ? `–${p.max_guests}` : "+"} • Delivery:{" "}
                    {formatBDT(Number(p.delivery_charge || 0))}
                  </p>
                  {Array.isArray(p.includes) && p.includes.length > 0 && (
                    <ul className="mt-4 space-y-1 text-sm text-muted">
                      {p.includes.map((inc: string, i: number) => (
                        <li key={i} className="flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 text-forest" /> {inc}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="mt-6">
                  <Link href={`/quote?vendor=${vendor.id}&package=${p.id}`}>
                    <Button className="w-full">
                      Request Quote for this Package
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Menu Items + Direct Order */}
      <section className="mt-12">
        <h2 className="text-2xl font-semibold text-forest-deep">
          Food Menu & Direct Order
        </h2>
        {!menuItems || menuItems.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            No individual menu items listed yet. You can still request a custom quote.
          </p>
        ) : (
          <>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {menuItems.map((item: any) => (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-2xl border border-charcoal/10 bg-white shadow-card"
                >
                  {item.image_url && (
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="h-36 w-full object-cover"
                    />
                  )}
                  <div className="p-5">
                    <p className="text-xs text-muted">
                      {(item.categories as { name?: string } | null)?.name ||
                        "Menu"}
                    </p>
                    <h3 className="mt-1 font-medium text-forest-deep">
                      {item.name}
                    </h3>
                    <p className="mt-1 text-sm text-muted">{item.description}</p>
                    <div className="mt-3 flex items-center justify-between text-sm">
                      <span className="font-semibold text-forest">
                        {formatBDT(Number(item.price))}
                      </span>
                      <span className="text-xs text-muted">
                        {item.serving_size || item.currency || "BDT"}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <MenuOrderBuilder vendorId={vendor.id} menuItems={menuItems as any} />
          </>
        )}
      </section>
    </div>
  );
}