import Link from "next/link";
import {
  MapPin, ShieldCheck, Star, UtensilsCrossed, FileText,
  MessageSquare, Pencil, Settings as SettingsIcon,
  Plus, CalendarDays, Phone,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatBDT } from "@/lib/utils";
import { getBusinessTypeLabel } from "@/lib/vendor-categories";
import { MenuOrderBuilder } from "@/components/vendor/menu-order-builder";
import { AboutReadMore } from "@/components/vendor/about-read-more";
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
  const supabase: any = createClient();

  const reviewList: any[] = Array.isArray(reviews) ? reviews : [];
  const reviewCount = reviewList.length;
  const avgRating = reviewCount > 0
    ? reviewList.reduce((sum: number, r: any) => sum + Number(r?.rating || 0), 0) / reviewCount
    : 0;

  let completedCount = 0;
  let happyClients = 0;
  try {
    if (v.id) {
      const { data: ords } = await supabase.from("orders")
        .select("customer_id, status").eq("vendor_id", v.id);
      const done = ((ords ?? []) as any[]).filter((o) => ["completed", "delivered"].includes(String(o.status || "")));
      completedCount = done.length;
      happyClients = new Set(done.map((o) => String(o.customer_id || "")).filter(Boolean)).size;
    }
  } catch {}

  let vendorUserId: string | undefined;
  try {
    if (v.id) {
      const { data: ownerRow } = await supabase.from("vendor_members")
        .select("user_id").eq("vendor_id", v.id).eq("is_active", true).limit(1).maybeSingle();
      vendorUserId = ownerRow?.user_id as string | undefined;
    }
  } catch {}

  const gallery: string[] = Array.isArray(v.gallery_urls)
    ? v.gallery_urls
    : Array.isArray(v.portfolio_urls) ? v.portfolio_urls : [];

  const isVerified = v.status === "verified";
  const isOwnerMode = preview;
  const lockClass = preview ? "pointer-events-none opacity-70" : "";
  const pkgList: any[] = Array.isArray(packages) ? packages : [];
  const itemList: any[] = Array.isArray(menuItems) ? menuItems : [];

  const memberSince = v.created_at || v.verified_at
    ? new Date(v.created_at || v.verified_at).toLocaleDateString("en-US", { month: "short", year: "numeric" })
    : "New";

  return (
    <div className="mx-auto max-w-3xl px-0 pb-24 pt-0 md:px-4 md:py-6">
      <div className="overflow-hidden bg-white shadow-card md:rounded-3xl md:border md:border-charcoal/10">
        <div className="relative h-40 w-full md:h-52">
          {v.cover_url ? (
            <img src={v.cover_url} alt="Cover" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-forest via-forest-deep to-forest/80 text-white">
              <UtensilsCrossed className="h-10 w-10 opacity-50" />
            </div>
          )}
          <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3">
            <Link href={preview ? "/vendor/dashboard" : "/caterers"}
              className="grid h-9 w-9 place-items-center rounded-full bg-white/90 text-charcoal shadow">
              ←
            </Link>
            <Link href="/notifications" className="relative grid h-9 w-9 place-items-center rounded-full bg-white/90 text-charcoal shadow">
              🔔
            </Link>
          </div>
        </div>

        <div className="relative px-4 pb-5 md:px-6">
          {/* Logo + Stats — responsive safe */}
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-2">
            <div className="relative">
              {v.logo_url ? (
                <img src={v.logo_url} alt="Logo"
                  className="h-20 w-20 rounded-full border-4 border-white bg-white object-cover shadow-md md:h-24 md:w-24" />
              ) : (
                <div className="grid h-20 w-20 place-items-center rounded-full border-4 border-white bg-terracotta text-2xl font-bold text-white shadow-md md:h-24 md:w-24">
                  {String(v.business_name || "C").charAt(0).toUpperCase()}
                </div>
              )}
              {isVerified && (
                <span className="absolute bottom-1 right-1 grid h-6 w-6 place-items-center rounded-full bg-blue-600 text-white ring-2 ring-white">
                  ✓
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2 pb-1 text-center sm:gap-3">
              <div>
                <p className="text-sm font-bold text-forest-deep">{completedCount}+</p>
                <p className="text-[10px] text-muted">Events</p>
              </div>
              <span className="h-8 w-px bg-charcoal/10" />
              <div>
                <p className="text-sm font-bold text-forest-deep">
                  {reviewCount > 0 ? avgRating.toFixed(1) : "New"} <span className="text-amber-500">★</span>
                </p>
                <p className="text-[10px] text-muted">Rating</p>
              </div>
              <span className="h-8 w-px bg-charcoal/10" />
              <div>
                <p className="text-sm font-bold text-forest-deep">{happyClients}+</p>
                <p className="text-[10px] text-muted">Clients</p>
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <h1 className="text-xl font-bold text-forest-deep md:text-2xl">{v.business_name || "Catering Business"}</h1>
            {isVerified && <ShieldCheck className="h-5 w-5 text-blue-600" />}
          </div>
          <p className="text-sm text-muted">
            {getBusinessTypeLabel(v.business_type || "individual_caterer")}
          </p>

          {(v.tagline || v.description) && (
            <p className="mt-2 text-sm text-charcoal line-clamp-2">
              {v.tagline || v.description}
            </p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {v.city || "Bangladesh"}{v.district ? `, ${v.district}` : ""}
            </span>
            {v.phone && (
              <span className="inline-flex items-center gap-1">
                <Phone className="h-3.5 w-3.5" /> {v.phone}
              </span>
            )}
          </div>

          {/* Action buttons */}
          <div className="mt-4 flex flex-wrap gap-2">
            {isOwnerMode ? (
              <>
                <Link href="/vendor/profile-builder" className="flex-1">
                  <Button className="w-full rounded-full bg-terracotta hover:opacity-90">
                    <Pencil className="mr-1.5 h-4 w-4" /> Edit Profile
                  </Button>
                </Link>
                <Link href="/vendor/menu" className="flex-1">
                  <Button variant="secondary" className="w-full rounded-full">
                    <UtensilsCrossed className="mr-1.5 h-4 w-4" /> View Menu
                  </Button>
                </Link>
                <Link href="/vendor/settings">
                  <Button variant="secondary" className="rounded-full px-3">
                    <SettingsIcon className="h-4 w-4" />
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <Link href={`/quote?vendor=${v.id}`} className="flex-1">
                  <Button className="w-full rounded-full bg-terracotta hover:opacity-90">
                    <FileText className="mr-1.5 h-4 w-4" /> Get Quote
                  </Button>
                </Link>
                {vendorUserId && (
                  <Link href={`/messages?with=${vendorUserId}`} className="flex-1">
                    <Button variant="secondary" className="w-full rounded-full">
                      <MessageSquare className="mr-1.5 h-4 w-4" /> Message
                    </Button>
                  </Link>
                )}
              </>
            )}
          </div>

          {/* Verified + Member Since */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-50/80 p-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              <div>
                <p className="text-xs font-semibold text-emerald-800">
                  {isVerified ? "Verified Business" : "Verification Pending"}
                </p>
                <p className="text-[11px] text-muted">
                  {isVerified ? "Trusted by customers" : "Under admin review"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted">
              <CalendarDays className="h-4 w-4" /> Member Since {memberSince}
            </div>
          </div>

          {/* About with Read More */}
          {v.description && (
            <div className="mt-4">
              <h2 className="text-sm font-bold text-forest-deep">About Us</h2>
              <AboutReadMore text={v.description} />
            </div>
          )}

          {/* Gallery row */}
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
            {gallery.slice(0, 3).map((url, i) => (
              <img key={i} src={url} alt={`Gallery ${i + 1}`}
                className="h-20 w-28 shrink-0 rounded-xl border border-charcoal/10 object-cover" />
            ))}
            {isOwnerMode && (
              <Link href="/vendor/profile-builder"
                className="grid h-20 w-24 shrink-0 place-items-center rounded-xl border border-dashed border-charcoal/25 bg-cream/40 text-center text-[10px] text-muted">
                <span><Plus className="mx-auto h-4 w-4" /> Add Photo</span>
              </Link>
            )}
          </div>

          <div className="mt-4 flex gap-4 overflow-x-auto border-b border-charcoal/10 pb-1 text-xs font-medium">
            <a href="#menu" className="border-b-2 border-terracotta pb-1 text-terracotta">Menu</a>
            <a href="#packages" className="pb-1 text-muted">Packages</a>
            <a href="#reviews" className="pb-1 text-muted">Reviews</a>
            <a href="#portfolio" className="pb-1 text-muted">Portfolio</a>
          </div>
        </div>
      </div>

      {/* PACKAGES */}
      <section id="packages" className="mt-6 px-4 md:px-0">
        <h2 className="text-lg font-semibold text-forest-deep">Catering Packages ({pkgList.length})</h2>
        {pkgList.length === 0 ? (
          <p className="mt-2 text-xs text-muted">No fixed packages yet — request a custom quote.</p>
        ) : (
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            {pkgList.map((p: any) => (
              <div key={p.id} className="overflow-hidden rounded-2xl border border-charcoal/10 bg-white shadow-card">
                {p.image_url && <img src={p.image_url} alt={p.name} className="h-32 w-full object-cover" />}
                <div className="p-4">
                  <h3 className="font-semibold text-forest-deep">{p.name}</h3>
                  <p className="mt-1 text-xs text-muted line-clamp-2">{p.description}</p>
                  <p className="mt-2 text-lg font-bold text-forest">
                    {formatBDT(Number(p.price || 0))}
                    <span className="text-xs font-normal text-muted">
                      {p.pricing_model === "per_person" ? " / person" : " / package"}
                    </span>
                  </p>
                  <div className={`mt-3 ${lockClass}`}>
                    <Link href={`/quote?vendor=${v.id}&package=${p.id}`}>
                      <Button className="w-full rounded-full" size="sm">Request Quote</Button>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* MENU + DIRECT ORDER */}
      <section id="menu" className="mt-8 px-4 md:px-0">
        <h2 className="text-lg font-semibold text-forest-deep">Food Menu ({itemList.length})</h2>
        {itemList.length === 0 ? (
          <p className="mt-2 text-xs text-muted">No menu items listed yet.</p>
        ) : (
          <>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {itemList.map((item: any) => (
                <div key={item.id} className="overflow-hidden rounded-2xl border border-charcoal/10 bg-white shadow-card">
                  {item.image_url && <img src={item.image_url} alt={item.name} className="h-28 w-full object-cover" />}
                  <div className="p-3">
                    <p className="text-[10px] text-muted">{(item.categories as any)?.name || "Menu"}</p>
                    <h3 className="font-medium text-forest-deep text-sm">{item.name}</h3>
                    <p className="mt-0.5 text-xs text-muted line-clamp-2">{item.description}</p>
                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span className="font-bold text-forest">{formatBDT(Number(item.price || 0))}</span>
                      <span className="text-muted">{item.serving_size || "BDT"}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className={`mt-4 ${lockClass}`}>
              <MenuOrderBuilder vendorId={String(v.id || "")} menuItems={itemList as any} />
            </div>
          </>
        )}
      </section>

      {/* REVIEWS */}
      <section id="reviews" className="mt-8 px-4 md:px-0">
        <h2 className="text-lg font-semibold text-forest-deep">Reviews ({reviewCount})</h2>
        {reviewCount === 0 ? (
          <p className="mt-2 text-xs text-muted">No reviews yet. This business is new on CaterHub BD.</p>
        ) : (
          <div className="mt-3 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card">
            <p className="text-3xl font-bold text-forest-deep">{avgRating.toFixed(1)}</p>
            <p className="text-xs text-muted">Based on {reviewCount} genuine review{reviewCount > 1 ? "s" : ""}</p>
            <div className="mt-2 flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n} className={`h-4 w-4 ${n <= Math.round(avgRating) ? "fill-amber-500 text-amber-500" : "text-charcoal/20"}`} />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* PORTFOLIO */}
      <section id="portfolio" className="mt-8 px-4 md:px-0">
        <h2 className="text-lg font-semibold text-forest-deep">Portfolio & Gallery</h2>
        {gallery.length === 0 ? (
          <p className="mt-2 text-xs text-muted">No portfolio photos uploaded yet.</p>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
            {gallery.map((url: string, i: number) => (
              <img key={i} src={url} alt={`Portfolio ${i + 1}`}
                className="h-32 w-full rounded-xl border border-charcoal/10 object-cover" />
            ))}
          </div>
        )}
      </section>

      {/* Areas */}
      {Array.isArray(areas) && areas.length > 0 && (
        <section className="mt-8 px-4 md:px-0">
          <h2 className="text-sm font-semibold text-forest-deep">Service Areas</h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {areas.map((a: any, i: number) => (
              <span key={a?.id || i} className="rounded-full border border-charcoal/15 px-2.5 py-1 text-xs text-muted">
                {a?.area ? `${a.area}, ` : ""}{a?.city || ""}
              </span>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}