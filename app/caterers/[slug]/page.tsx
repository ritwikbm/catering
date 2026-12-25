import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, Clock, Users, ShieldCheck, CheckCircle2 } from "lucide-react";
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
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = createClient();

  const { data: vendor } = await supabase
    .from("vendors")
    .select(
      "id, business_name, slug, tagline, description, city, district, business_type, service_categories, portfolio_urls, min_order_quantity, lead_time_hours, status, phone, email, years_experience"
    )
    .eq("slug", slug)
    .maybeSingle();

  if (!vendor) notFound();

  const [{ data: packages }, { data: menuItems }, { data: areas }] =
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
    ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      {/* Profile Header */}
      <div className="rounded-3xl border border-charcoal/10 bg-white p-8 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-semibold text-forest-deep">
                {vendor.business_name}
              </h1>
              {vendor.status === "verified" && (
                <Badge variant="success">
                  <ShieldCheck className="h-3.5 w-3.5" /> Verified
                </Badge>
              )}
              <Badge variant="outline">
                {getBusinessTypeLabel(vendor.business_type)}
              </Badge>
            </div>
            <p className="mt-2 text-muted">
              {vendor.tagline ?? vendor.description}
            </p>
            <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4" /> {vendor.city}, {vendor.district}
              </span>
              <span className="inline-flex items-center gap-1">
                <Users className="h-4 w-4" /> Min order:{" "}
                {vendor.min_order_quantity}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-4 w-4" /> Lead time:{" "}
                {vendor.lead_time_hours}h
              </span>
              {vendor.years_experience ? (
                <span>{vendor.years_experience}+ years experience</span>
              ) : null}
            </div>
          </div>
          <Link href={`/quote?vendor=${vendor.id}`}>
            <Button size="lg" variant="secondary">
              Request Custom Quote
            </Button>
          </Link>
        </div>

        {vendor.service_categories &&
          vendor.service_categories.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2 border-t border-charcoal/10 pt-4">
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
          <div className="mt-5 border-t border-charcoal/10 pt-4">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">
              Service areas
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {areas.map((a) => (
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

      {/* Packages */}
      <section className="mt-10">
        <h2 className="text-2xl font-semibold text-forest-deep">
          Catering Packages
        </h2>
        {!packages || packages.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            No fixed packages listed yet — request a custom quote tailored to
            your event.
          </p>
        ) : (
          <div className="mt-4 grid gap-6 md:grid-cols-2">
            {packages.map((p) => (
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
                    {formatBDT(Number(p.delivery_charge))}
                  </p>
                  {Array.isArray(p.includes) && p.includes.length > 0 && (
                    <ul className="mt-4 space-y-1 text-sm text-muted">
                      {p.includes.map((inc: string, i: number) => (
                        <li key={i} className="flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 text-forest" />{" "}
                          {inc}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="mt-6">
                  <Link
                    href={`/quote?vendor=${vendor.id}&package=${p.id}`}
                  >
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
        <h2 className="text-2xl font-semibold text-forest-deep">Menu Items</h2>
        {!menuItems || menuItems.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            No individual menu items listed yet.
          </p>
        ) : (
          <>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {menuItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card"
                >
                  <p className="text-xs text-muted">
                    {(item.categories as { name?: string } | null)?.name ??
                      "Menu"}
                  </p>
                  <h3 className="mt-1 font-medium text-forest-deep">
                    {item.name}
                  </h3>
                  <p className="mt-1 text-sm text-muted">
                    {item.description}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className="font-semibold text-forest">
                      {formatBDT(Number(item.price))}
                    </span>
                    <span className="text-xs text-muted">
                      {item.serving_size}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <MenuOrderBuilder
              vendorId={vendor.id}
              menuItems={menuItems as any}
            />
          </>
        )}
      </section>
    </div>
  );
}