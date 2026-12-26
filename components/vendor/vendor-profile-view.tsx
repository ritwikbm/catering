import Link from "next/link";
import {
  MapPin, Clock, Users, ShieldCheck, CheckCircle2, Star,
  UtensilsCrossed, FileText, Image as ImageIcon, MessageSquare, Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatBDT } from "@/lib/utils";
import { getBusinessTypeLabel } from "@/lib/vendor-categories";
import { MenuOrderBuilder } from "@/components/vendor/menu-order-builder";
import { createClient } from "@/lib/supabase/server";

type Props = {
  vendor: any;
  packages: any[];
  menuItems: any[];
  areas: any[];
  reviews: any[];
  preview?: boolean;
};

export async function VendorProfileView({
  vendor, packages, menuItems, areas, reviews, preview = false,
}: Props) {
  const v = vendor || {};
  const reviewList: any[] = Array.isArray(reviews) ? reviews : [];
  const reviewCount = reviewList.length;
  const avgRating = reviewCount > 0
    ? reviewList.reduce((sum: number, r: any) => sum + Number(r?.rating || 0), 0) / reviewCount
    : 0;

  const gallery: string[] = Array.isArray(v.gallery_urls)
    ? v.gallery_urls
    : Array.isArray(v.portfolio_urls)
    ? v.portfolio_urls
    : [];

  const isVerified = v.status === "verified";
  const lockClass = preview ? "pointer-events-none opacity-75" : "";

  // ভেন্ডরের owner user_id (Message button-এর জন্য)
  let vendorUserId: string | undefined;
  if (v.id) {
    const supabase: any = createClient();
    const { data: ownerRow } = await supabase.from("vendor_members")
      .select("user_id").eq("vendor_id", v.id).eq("is_active", true).limit(1).maybeSingle();
    vendorUserId = ownerRow?.user_id as string | undefined;
  }

  const pkgCount = Array.isArray(packages) ? packages.length : 0;
  const itemCount = Array.isArray(menuItems) ? menuItems.length : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      {/* HERO */}
      <div className="overflow-hidden rounded-3xl border border-charcoal/10 bg-white shadow-card">
        <div className="relative h-48 w-full md:h-64">
          {v.cover_url ? (
            <img src={v.cover_url} alt={`${v.business_name || "Vendor"} cover`} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-forest via-forest-deep to-forest/80 text-white">
              <UtensilsCrossed className="h-12 w-12 opacity-50" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
        </div>

        <div className="relative px-5 pb-6 md:px-8">
          <div className="-mt-14 flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-end gap-4">
              {v.logo_url ? (
                <img src={v.logo_url} alt={`${v.business_name || "Vendor"} logo`}
                  className="h-24 w-24 rounded-2xl border-4 border-white bg-white object-cover shadow-md" />
              ) : (
                <div className="grid h-24 w-24 place-items-center rounded-2xl border-4 border-white bg-forest text-3xl font-bold text-white shadow-md">
                  {String(v.business_name || "V").charAt(0).toUpperCase()}
                </div>
              )}
              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold text-forest-deep md:text-3xl">
                    {v.business_name || "Catering Business"}
                  </h1>
                  {isVerified && (
                    <Badge variant="success">
                      <ShieldCheck className="h-3.5 w-3.5" /> Verified
                    </Badge>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                  {v.business_type && (
                    <span className="rounded-full bg-forest-soft px-2.5 py-0.5 font-medium text-forest">
                      {getBusinessTypeLabel(v.business_type)}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-amber-600">
                    <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                    {reviewCount > 0
                      ? `${avgRating.toFixed(1)} (${reviewCount})`
                      : "New"}
                  </span>
                </div>
              </div>
            </div>

            <div className={`flex flex-wrap gap-2 pb-1 ${lockClass}`}>
              <Link href={`/quote?vendor=${v.id}`}>
                <Button size="lg" variant="secondary">
                  <FileText className="mr-2 h-4 w-4" /> Get Quote
                </Button>
              </Link>
              {vendorUserId && (
                <Link href={`/messages?with=${vendorUserId}`}>
                  <Button size="lg">
                    <MessageSquare className="mr-2 h-4 w-4" /> Message
                  </Button>
                </Link>
              )}
            </div>
          </div>

          {(v.tagline || v.description) && (
            <p className="mt-4 text-sm leading-relaxed text-charcoal">
              {v.tagline || v.description}
            </p>
          )}

          {/* STATS */}
          <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-charcoal/10 pt-4 text-sm text-muted">
            {(v.city || v.district) && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                {v.city || ""}{v.district ? `, ${v.district}` : ""}
              </span>
            )}
            {v.min_order_quantity ? (
              <span className="inline-flex items-center gap-1">
                <Users className="h-4 w-4" /> Min order: {v.min_order_quantity}
              </span>
            ) : null}
            {v.lead_time_hours ? (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-4 w-4" /> Lead time: {v.lead_time_hours}h
              </span>
            ) : null}
            {v.years_experience ? <span>{v.years_experience}+ yrs experience</span> : null}
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-4 w-4" /> {itemCount} menu items • {pkgCount} packages
            </span>
          </div>

          {Array.isArray(v.service_categories) && v.service_categories.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {v.service_categories.map((sc: any, i: number) => (
                <span key={`${sc}-${i}`} className="rounded-full bg-forest-soft px-3 py-1 text-xs font-medium text-forest">
                  {String(sc)}
                </span>
              ))}
            </div>
          )}

          {Array.isArray(areas) && areas.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted">Service areas</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {areas.map((a: any, i: number) => (
                  <span key={a?.id || i} className="rounded-full border border-charcoal/15 px-3 py-1 text-xs text-muted">
                    {a?.area ? `${a.area}, ` : ""}{a?.city || ""}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* GALLERY */}
      {gallery.length > 0 && (
        <section className="mt-10">
          <h2 className="flex items-center gap-2 text-2xl font-semibold text-forest-deep">
            <ImageIcon className="h-5 w-5" /> Gallery
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            {gallery.slice(0, 8).map((url: string, i: number) => (
              <img key={i} src={url} alt={`Gallery ${i + 1}`}
                className="h-40 w-full rounded-2xl border border-charcoal/10 object-cover shadow-sm" />
            ))}
          </div>
        </section>
      )}

      {/* PACKAGES */}
      <section className="mt-12">
        <h2 className="text-2xl font-semibold text-forest-deep">Catering Packages</h2>
        {pkgCount === 0 ? (
          <p className="mt-3 text-sm text-muted">
            No fixed packages listed yet — request a custom quote tailored to your event.
          </p>
        ) : (
          <div className="mt-4 grid gap-6 md:grid-cols-2">
            {packages.map((p: any, idx: number) => (
              <div key={p?.id || idx}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-charcoal/10 bg-white shadow-card">
                {p?.image_url && (
                  <img src={p.image_url} alt={p.name || "Package"} className="h-40 w-full object-cover" />
                )}
                <div className="p-6">
                  <h3 className="text-lg font-semibold text-forest-deep">{p.name}</h3>
                  <p className="mt-1 text-sm text-muted">{p.description}</p>
                  <p className="mt-3 text-xl font-semibold text-forest">
                    {formatBDT(Number(p.price || 0))}
                    <span className="text-sm font-normal text-muted">
                      {p.pricing_model === "per_person" ? " / person" : " / package"}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Guests: {p.min_guests}{p.max_guests ? `–${p.max_guests}` : "+"} • Delivery:{" "}
                    {formatBDT(Number(p.delivery_charge || 0))}
                  </p>
                  {Array.isArray(p.includes) && p.includes.length > 0 && (
                    <ul className="mt-4 space-y-1 text-sm text-muted">
                      {p.includes.map((inc: any, i: number) => (
                        <li key={i} className="flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 text-forest" /> {String(inc)}
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className={`mt-6 ${lockClass}`}>
                    <Link href={`/quote?vendor=${v.id}&package=${p.id}`}>
                      <Button className="w-full">Request Quote for this Package</Button>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* MENU */}
      <section className="mt-12">
        <h2 className="text-2xl font-semibold text-forest-deep">Food Menu & Direct Order</h2>
        {itemCount === 0 ? (
          <p className="mt-3 text-sm text-muted">
            No individual menu items listed yet. You can still request a custom quote.
          </p>
        ) : (
          <>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {menuItems.map((item: any, idx: number) => (
                <div key={item?.id || idx} className="overflow-hidden rounded-2xl border border-charcoal/10 bg-white shadow-card">
                  {item?.image_url && (
                    <img src={item.image_url} alt={item.name || "Menu item"} className="h-36 w-full object-cover" />
                  )}
                  <div className="p-5">
                    <p className="text-xs text-muted">{(item.categories as any)?.name || "Menu"}</p>
                    <h3 className="mt-1 font-medium text-forest-deep">{item.name}</h3>
                    <p className="mt-1 text-sm text-muted">{item.description}</p>
                    <div className="mt-3 flex items-center justify-between text-sm">
                      <span className="font-semibold text-forest">{formatBDT(Number(item.price || 0))}</span>
                      <span className="text-xs text-muted">{item.serving_size || "BDT"}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className={`mt-6 ${lockClass}`}>
              <MenuOrderBuilder vendorId={String(v.id || "")} menuItems={menuItems as any} />
            </div>
          </>
        )}
      </section>

      {/* REVIEWS */}
      <section className="mt-12">
        <h2 className="flex items-center gap-2 text-2xl font-semibold text-forest-deep">
          <Star className="h-5 w-5 fill-amber-500 text-amber-500" /> Reviews
        </h2>
        {reviewCount === 0 ? (
          <p className="mt-3 text-sm text-muted">No customer reviews yet. This business is new on CaterHub BD.</p>
        ) : (
          <div className="mt-4 rounded-2xl border border-charcoal/10 bg-white p-6 shadow-card">
            <p className="text-3xl font-bold text-forest-deep">{avgRating.toFixed(1)}</p>
            <p className="text-xs text-muted">Based on {reviewCount} review{reviewCount > 1 ? "s" : ""}</p>
            <div className="mt-3 flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n}
                  className={`h-5 w-5 ${n <= Math.round(avgRating) ? "fill-amber-500 text-amber-500" : "text-charcoal/20"}`} />
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}