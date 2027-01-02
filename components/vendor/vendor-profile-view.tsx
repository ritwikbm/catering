
import Link from "next/link";
import { headers } from "next/headers";
import {
  MapPin, Clock, Users, ShieldCheck, CheckCircle2, Star,
  UtensilsCrossed, FileText, Image as ImageIcon, MessageSquare,
  Sparkles, CalendarDays, Send, Settings as SettingsIcon, Pencil,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatBDT } from "@/lib/utils";
import { getBusinessTypeLabel } from "@/lib/vendor-categories";
import { MenuOrderBuilder } from "@/components/vendor/menu-order-builder";
import { createVendorEventRequestAction } from "@/lib/actions/vendor-event-request";
import { createClient } from "@/lib/supabase/server";

type Props = {
  vendor: any;
  packages: any[];
  menuItems: any[];
  areas: any[];
  reviews: any[];
  menuUnavailable?: boolean;
  reviewsUnavailable?: boolean;
  preview?: boolean;
};

function formatReviewDate(value: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function RatingStars({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`h-4 w-4 ${
            n <= Math.round(rating)
              ? "fill-amber-500 text-amber-500"
              : "text-charcoal/20"
          }`}
        />
      ))}
    </div>
  );
}

export async function VendorProfileView({
  vendor,
  packages,
  menuItems,
  areas,
  reviews,
  menuUnavailable,
  reviewsUnavailable,
  preview = false,
}: Props) {
  const v = vendor || {};
  const reviewList: any[] = Array.isArray(reviews) ? reviews : [];

  const reviewCount = reviewList.length;
  const avgRating =
    reviewCount > 0
      ? reviewList.reduce(
          (sum: number, r: any) =>
            sum + Number(r?.rating || 0),
          0
        ) / reviewCount
      : 0;

  const gallery: string[] = Array.isArray(v.gallery_urls)
    ? v.gallery_urls
    : Array.isArray(v.portfolio_urls)
      ? v.portfolio_urls
      : [];

  const isVerified = v.status === "verified";
  const lockClass = preview ? "pointer-events-none opacity-75" : "";

  let vendorUserId: string | undefined;
  let customerEvents: any[] = [];
  let isLoggedIn = false;

  if (v.id && !preview) {
    const currentUserId = (await headers()).get("x-caterhub-user-id");
    isLoggedIn = Boolean(currentUserId);

    if (currentUserId) {
      const supabase: any = await createClient();
      const [{ data: vendorContact }, { data: events }] = await Promise.all([
        supabase.rpc("get_verified_vendor_contact", { p_vendor_id: v.id }),
        supabase
          .from("events")
          .select("id, event_name, event_date, event_type, event_code")
          .eq("customer_id", currentUserId)
          .eq("visibility", "private")
          .order("event_date", { ascending: true }),
      ]);
      vendorUserId = vendorContact ? String(vendorContact) : undefined;
      customerEvents = events ?? [];
    }
  }

  const pkgCount = Array.isArray(packages) ? packages.length : 0;
  const itemCount = Array.isArray(menuItems) ? menuItems.length : 0;

  return (
    <main className="min-h-screen bg-[#F7F7F2] px-3 py-5 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-6xl">
        {/* Profile header */}
        <section className="overflow-hidden rounded-3xl border border-charcoal/10 bg-white shadow-card">
          <div className="relative z-0 h-36 bg-[#E8EDE5] sm:h-52 md:h-60">
            {v.cover_url ? (
              <img
                src={v.cover_url}
                alt={`${v.business_name || "Vendor"} cover`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[#E8EDE5]">
                <UtensilsCrossed className="h-14 w-14 text-forest/20" />
              </div>
            )}
            {preview && (
              <Link href="/profile/settings" aria-label="Business and account settings" title="Settings" className="absolute right-4 top-4 z-30 grid h-10 w-10 place-items-center rounded-full bg-white/95 text-forest-deep shadow-md transition hover:bg-white">
                <SettingsIcon className="h-5 w-5" />
              </Link>
            )}
          </div>

          <div className="relative z-10 px-4 pb-6 sm:px-7 sm:pb-8">
            <div className="relative z-20 -mt-11 flex flex-col items-start gap-4 sm:-mt-14">
              <div className="relative z-30 h-24 w-24 shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-white shadow-md sm:h-28 sm:w-28">
                {v.logo_url ? (
                  <img
                    src={v.logo_url}
                    alt={`${v.business_name || "Vendor"} logo`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="grid h-full w-full place-items-center bg-forest text-3xl font-bold text-white">
                    {String(v.business_name || "V").charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              <div className="min-w-0 w-full">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="max-w-full break-words text-xl font-bold leading-tight text-forest-deep sm:text-2xl md:text-3xl">
                    {v.business_name || "Catering Business"}
                  </h1>

                  {isVerified && (
                    <Badge variant="success">
                      <ShieldCheck className="mr-1 h-3.5 w-3.5" />
                      Verified
                    </Badge>
                  )}
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  {v.business_type && (
                    <span className="rounded-full bg-forest-soft px-3 py-1 font-medium text-forest">
                      {getBusinessTypeLabel(v.business_type)}
                    </span>
                  )}

                  <span className="inline-flex items-center gap-1 font-medium text-amber-600">
                    <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                    {reviewCount > 0
                      ? `${avgRating.toFixed(1)} · ${reviewCount} reviews`
                      : "New on CaterHub"}
                  </span>
                </div>
                {preview && <Link href="/vendor/profile-builder" className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl bg-forest px-4 py-2 text-xs font-semibold text-white hover:bg-forest-deep"><Pencil className="h-3.5 w-3.5" /> Edit Business Profile</Link>}
              </div>

              {!preview && (
                <div className={`flex w-full flex-wrap gap-2 sm:w-auto ${lockClass}`}>
                  <Link href={`/quote?vendor=${v.id}`}>
                    <Button size="lg" variant="secondary">
                      <FileText className="mr-2 h-4 w-4" />
                      Get Quote
                    </Button>
                  </Link>

                  {vendorUserId && (
                    <Link href={`/messages?with=${vendorUserId}`}>
                      <Button size="lg">
                        <MessageSquare className="mr-2 h-4 w-4" />
                        Message
                      </Button>
                    </Link>
                  )}
                </div>
              )}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 border-y border-charcoal/10 py-4 sm:grid-cols-4">
              <div>
                <p className="text-lg font-bold text-forest-deep">{itemCount}</p>
                <p className="text-xs text-muted">Menu items</p>
              </div>
              <div>
                <p className="text-lg font-bold text-forest-deep">{pkgCount}</p>
                <p className="text-xs text-muted">Packages</p>
              </div>
              <div>
                <p className="text-lg font-bold text-forest-deep">
                  {reviewCount > 0 ? avgRating.toFixed(1) : "—"}
                </p>
                <p className="text-xs text-muted">Average rating</p>
              </div>
              <div>
                <p className="text-lg font-bold text-forest-deep">
                  {v.years_experience ? `${v.years_experience}+` : "—"}
                </p>
                <p className="text-xs text-muted">Years experience</p>
              </div>
            </div>


          </div>
        </section>


        <nav aria-label="Business profile sections" className="mt-4 flex gap-6 overflow-x-auto border-b border-charcoal/10 bg-white px-2 py-3 text-sm font-semibold text-muted">
          <a href="#about" className="shrink-0 text-forest hover:text-terracotta">About</a>
          <a href="#packages" className="shrink-0 hover:text-terracotta">Packages</a>
          <a href="#food-menu" className="shrink-0 hover:text-terracotta">Food Menu</a>
          <a href="#portfolio" className="shrink-0 hover:text-terracotta">Portfolio</a>
          <a href="#reviews" className="shrink-0 hover:text-terracotta">Reviews</a>
        </nav>
        <section id="about" className="mt-8 scroll-mt-28 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card sm:p-6">
          <h2 className="text-xl font-bold text-forest-deep">About</h2>
          {v.tagline && <p className="mt-2 text-sm font-semibold text-forest-deep">{v.tagline}</p>}
          {v.description ? <p className="mt-2 whitespace-pre-line text-sm leading-7 text-charcoal">{v.description}</p> : <p className="mt-2 text-sm leading-6 text-muted">This business has not added an introduction yet.</p>}
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-3 text-sm text-muted">
            {(v.city || v.district) && <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" />{v.city || ""}{v.district ? ", " + v.district : ""}</span>}
            {v.min_order_quantity ? <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4" />Minimum order: {v.min_order_quantity}</span> : null}
            {v.lead_time_hours ? <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" />Lead time: {v.lead_time_hours}h</span> : null}
          </div>
          {Array.isArray(v.service_categories) && v.service_categories.length > 0 && (
            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Services</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {v.service_categories.map((sc: any, i: number) => <span key={String(sc) + i} className="rounded-full bg-forest-soft px-3 py-1.5 text-xs font-medium text-forest">{String(sc)}</span>)}
              </div>
            </div>
          )}
          {Array.isArray(areas) && areas.length > 0 && (
            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Service areas</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {areas.map((a: any, i: number) => <span key={a?.id || i} className="rounded-full border border-charcoal/15 px-3 py-1.5 text-xs text-muted">{a?.area ? a.area + ", " : ""}{a?.city || ""}</span>)}
              </div>
            </div>
          )}
        </section>        {/* Packages */}
        <section id="packages" className="mt-10 scroll-mt-28">
          <div>
            <h2 className="text-xl font-bold text-forest-deep sm:text-2xl">
              Catering Packages
            </h2>
            <p className="mt-1 text-sm text-muted">
              Explore available packages for your event.
            </p>
          </div>

          {pkgCount === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-charcoal/20 bg-white p-5">
              <p className="text-sm text-muted">
                No fixed packages listed yet. Request a custom quote tailored
                to your event.
              </p>
              {preview && (
                <Link href="/vendor/menu" className="mt-3 inline-flex min-h-10 items-center text-sm font-semibold text-forest">
                  Add catering packages
                </Link>
              )}
            </div>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {packages.map((p: any, idx: number) => (
                <article
                  key={p?.id || idx}
                  className="flex flex-col overflow-hidden rounded-2xl border border-charcoal/10 bg-white shadow-card"
                >
                  {p?.image_url && (
                    <img
                      src={p.image_url}
                      alt={p.name || "Package"}
                      className="h-44 w-full object-cover"
                    />
                  )}

                  <div className="flex flex-1 flex-col p-4 sm:p-6">
                    <h3 className="text-lg font-semibold text-forest-deep">
                      {p.name}
                    </h3>

                    {p.description && (
                      <p className="mt-1 text-sm leading-6 text-muted">
                        {p.description}
                      </p>
                    )}

                    <p className="mt-4 text-xl font-bold text-forest">
                      {formatBDT(Number(p.price || 0))}
                      <span className="text-sm font-normal text-muted">
                        {p.pricing_model === "per_person"
                          ? " / person"
                          : " / package"}
                      </span>
                    </p>

                    <p className="mt-2 text-xs leading-5 text-muted">
                      Guests: {p.min_guests}
                      {p.max_guests ? `–${p.max_guests}` : "+"}
                      {" · "}
                      Delivery: {formatBDT(Number(p.delivery_charge || 0))}
                    </p>

                    {Array.isArray(p.includes) && p.includes.length > 0 && (
                      <ul className="mt-4 space-y-2 text-sm text-muted">
                        {p.includes.map((inc: any, i: number) => (
                          <li key={i} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
                            {String(inc)}
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className={`mt-auto pt-6 ${lockClass}`}>
                      <Link href={`/packages/${p.id}/order`}>
                        <Button className="min-h-11 w-full">View & Order</Button>
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Menu */}
        <section id="food-menu" className="mt-10 scroll-mt-28">
          <div>
            <h2 className="text-xl font-bold text-forest-deep sm:text-2xl">
              Food Menu & Direct Order
            </h2>
            <p className="mt-1 text-sm text-muted">
              Browse individual dishes and build your order.
            </p>
          </div>

          {menuUnavailable ? (
            <p role="alert">Could not load the menu. Please retry.</p>
          ) : itemCount === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-charcoal/20 bg-white p-5">
              <p className="text-sm text-muted">
                No individual menu items listed yet. You can still request a
                custom quote.
              </p>
              {preview && (
                <Link href="/vendor/menu" className="mt-3 inline-flex min-h-10 items-center text-sm font-semibold text-forest">
                  Add food menu items
                </Link>
              )}
            </div>
          ) : (
            <>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                {menuItems.map((item: any, idx: number) => (
                  <article
                    key={item?.id || idx}
                    className="overflow-hidden rounded-2xl border border-charcoal/10 bg-white shadow-card"
                  >
                    {item?.image_url && (
                      <img
                        src={item.image_url}
                        alt={item.name || "Menu item"}
                        className="h-40 w-full object-cover"
                      />
                    )}

                    <div className="p-4 sm:p-5">
                      <p className="text-xs text-muted">
                        {(item.categories as any)?.name || "Menu"}
                      </p>
                      <h3 className="mt-1 font-semibold text-forest-deep">
                        {item.name}
                      </h3>

                      {item.description && (
                        <p className="mt-1 line-clamp-3 text-sm leading-6 text-muted">
                          {item.description}
                        </p>
                      )}

                      <div className="mt-3 flex items-center justify-between gap-2 text-sm">
                        <span className="font-bold text-forest">
                          {formatBDT(Number(item.price || 0))}
                        </span>
                        <span className="text-xs text-muted">
                          {item.serving_size || ""}
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              <div className={`mt-6 ${lockClass}`}>
                <MenuOrderBuilder
                  vendorId={String(v.id || "")}
                  menuItems={menuItems as any}
                />
              </div>
            </>
          )}
        </section>


        <section id="portfolio" className="mt-10 scroll-mt-28">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xl font-bold text-forest-deep sm:text-2xl">
              <ImageIcon className="h-5 w-5" /> Portfolio & Gallery
            </h2>
            <span className="text-xs text-muted">{gallery.length} photos</span>
          </div>
          {gallery.length > 0 ? (
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 md:grid-cols-4">
              {gallery.slice(0, 20).map((url: string, i: number) => (
                <div key={url + i} className="overflow-hidden rounded-2xl border border-charcoal/10 bg-white">
                  <img src={url} alt={"Portfolio photo " + (i + 1)} className="aspect-square w-full object-cover" />
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-dashed border-charcoal/20 bg-white p-5">
              <p className="text-sm text-muted">No portfolio photos have been added yet.</p>
              {preview && <Link href="/vendor/profile-builder" className="mt-3 inline-flex min-h-10 items-center text-sm font-semibold text-forest">Add portfolio photos</Link>}
            </div>
          )}
        </section>        {/* Reviews */}
        <section id="reviews" className="mt-10 scroll-mt-28 pb-8">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-bold text-forest-deep sm:text-2xl">
              <Star className="h-5 w-5 fill-amber-500 text-amber-500" />
              Customer Reviews
            </h2>
            <p className="mt-1 text-sm text-muted">
              Experiences shared by customers who ordered from this business.
            </p>
          </div>

          {reviewsUnavailable ? (
            <p role="alert">Could not load reviews. Please retry.</p>
          ) : reviewCount === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-charcoal/20 bg-white p-6 text-center">
              <Star className="mx-auto h-8 w-8 text-amber-400" />
              <p className="mt-3 font-medium text-forest-deep">
                No customer reviews yet
              </p>
              <p className="mt-1 text-sm text-muted">
                Customer feedback will appear here after completed orders.
              </p>
            </div>
          ) : (
            <>
              <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card sm:flex-row sm:items-center sm:gap-8 sm:p-6">
                <div>
                  <p className="text-4xl font-bold text-forest-deep">
                    {avgRating.toFixed(1)}
                    <span className="ml-1 text-base font-normal text-muted">
                      / 5
                    </span>
                  </p>
                  <div className="mt-2">
                    <RatingStars rating={avgRating} />
                  </div>
                  <p className="mt-2 text-xs text-muted">
                    Based on {reviewCount} review
                    {reviewCount !== 1 ? "s" : ""}
                  </p>
                </div>

                <div className="hidden h-16 w-px bg-charcoal/10 sm:block" />

                <p className="max-w-sm text-sm leading-6 text-muted">
                  Ratings and written feedback from customers help others
                  choose the right catering business for their events.
                </p>
              </div>

              <div className="mt-4 grid gap-3">
                {reviewList.slice(0, 12).map((review: any, index: number) => {
                  const rating = Math.min(
                    5,
                    Math.max(0, Number(review?.rating || 0))
                  );
                  const comment = String(review?.comment || "").trim();

                  if (!comment) return null;

                  return (
                    <article
                      key={`${review?.created_at || "review"}-${index}`}
                      className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <RatingStars rating={rating} />
                        <span className="text-xs text-muted">
                          {formatReviewDate(review?.created_at)}
                        </span>
                      </div>

                      <p className="mt-3 whitespace-pre-line text-sm leading-7 text-charcoal">
                        {comment}
                      </p>
                    </article>
                  );
                })}

                {!reviewList.some(
                  (review: any) =>
                    String(review?.comment || "").trim().length > 0
                ) && (
                  <div className="rounded-2xl border border-charcoal/10 bg-white p-5">
                    <p className="text-sm text-muted">
                      Customers have submitted ratings, but no written
                      comments are available yet.
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </section>
        {/* Existing event request */}
        {!preview && isLoggedIn && (
          <section className="mt-10 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-6">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-forest-soft p-2">
                <CalendarDays className="h-5 w-5 text-forest" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-forest-deep">
                  Request This Vendor for an Existing Event
                </h2>
                <p className="mt-1 text-sm leading-6 text-muted">
                  Select one of your private events. Its date, location and
                  guest details will be attached automatically. You can send
                  separate requests to different vendors for the same event.
                </p>
              </div>
            </div>

            {customerEvents.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-charcoal/20 p-4">
                <p className="text-sm text-muted">
                  You don't have a private event yet.
                </p>
                <Link
                  href="/events/new"
                  className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-forest underline"
                >
                  Create a Private Event
                </Link>
              </div>
            ) : (
              <form
                action={createVendorEventRequestAction}
                className="mt-5 space-y-4"
              >
                <input type="hidden" name="vendor_id" value={v.id} />

                <div>
                  <label className="text-sm font-medium">
                    Choose your event *
                  </label>
                  <select
                    name="event_id"
                    required
                    defaultValue=""
                    className="mt-2 h-12 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm"
                  >
                    <option value="" disabled>
                      Select a private event
                    </option>
                    {customerEvents.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.event_name} — {ev.event_date}
                        {ev.event_code ? ` (${ev.event_code})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium">
                    Requested food items *
                  </label>
                  <p className="mt-1 text-xs text-muted">
                    Add one item per line: item name | quantity | unit | notes
                  </p>
                  <textarea
                    name="items_raw"
                    rows={5}
                    required
                    placeholder={
                      "Chicken Biryani | 200 | plates | less spicy\nBorhani | 200 | glasses |\nJorda | 200 | servings |"
                    }
                    className="mt-2 w-full rounded-xl border border-charcoal/15 p-3 font-mono text-sm"
                  />
                </div>

                <Button type="submit" size="lg">
                  <Send className="mr-2 h-4 w-4" />
                  Send Direct Request
                </Button>
              </form>
            )}
          </section>
        )}

        {!preview && !isLoggedIn && (
          <section className="mt-10 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
            <h2 className="text-lg font-semibold text-forest-deep">
              Request This Vendor for an Event
            </h2>
            <p className="mt-1 text-sm text-muted">
              Sign in to attach one of your private events and send a direct
              request.
            </p>
            <Link
              href={`/login?next=${encodeURIComponent(
                `/caterers/${v.slug || ""}`
              )}`}
              className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-forest px-5 py-3 text-sm font-semibold text-white sm:w-auto"
            >
              Sign in to continue
            </Link>
          </section>
        )}

      </div>
    </main>
  );
}
