import { BackLink } from "@/components/app/back-link";
import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { CalendarDays, MapPin, Users, Trash2, XCircle, Clock, ShoppingBag, Send, Eye, Globe, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";
import { customerStatusLabel } from "@/lib/status-labels";
import {
  addEventItemAction, removeEventItemAction, makeEventPublicAction,
  configureProcurementAction, createEventVendorRequestAction, cancelSuborderAction,
} from "@/lib/actions/events";

export const dynamic = "force-dynamic";

const VT_LABEL: Record<string, string> = {
  individual_caterer: "Individual Caterer",
  catering_company: "Catering Company",
  restaurant: "Restaurant",
  home_food: "Home-Based Food Business",
  hotel_banquet: "Hotel / Banquet",
  event_management: "Event Management",
};

export default async function EventDetailPage({ params, searchParams }: { params: any; searchParams?: any }) {
  const resolved = await Promise.resolve(params);
  const id = String(resolved?.id || "");
  const sp = (await Promise.resolve(searchParams)) || {};

  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: eventRaw } = await supabase.from("events").select("*").eq("id", id).maybeSingle();
  const ev = eventRaw as any;
  if (!ev) notFound();
  if (ev.customer_id !== user.id) redirect("/dashboard");

  const [{ data: itemsRaw }, { data: requestsRaw }, { data: ordersRaw }, { data: vendorsRaw }] = await Promise.all([
    supabase.from("event_items").select("*").eq("event_id", id).order("created_at", { ascending: true }),
    supabase.from("quotation_requests").select("*").eq("event_id", id).order("created_at", { ascending: false }),
    supabase.from("orders").select("*, vendors(business_name, slug, city)").eq("event_id", id).order("created_at", { ascending: false }),
    supabase.from("vendors").select("id, business_name, city, business_type").eq("status", "verified").order("business_name"),
  ]);

  const items: any[] = (itemsRaw ?? []) as any[];
  const requests: any[] = (requestsRaw ?? []) as any[];
  const orders: any[] = (ordersRaw ?? []) as any[];
  const vendors: any[] = (vendorsRaw ?? []) as any[];

  const itemsByReq = new Map<string, any[]>();
  items.forEach((it) => {
    if (it.quotation_request_id) {
      const arr = itemsByReq.get(String(it.quotation_request_id)) ?? [];
      arr.push(it);
      itemsByReq.set(String(it.quotation_request_id), arr);
    }
  });

  const publicReq = requests.find((r) => r.is_public === true && r.ordering_method === "public_bidding");
  const directReqs = requests.filter((r) => r.ordering_method === "direct_custom");

  const confirmedOrders = orders.filter((o) => ["confirmed","preparing","ready_for_dispatch","out_for_delivery","delivered","completed"].includes(String(o.status || "")));
  const totalConfirmed = confirmedOrders.reduce((s, o) => s + Number(o.grand_total || 0), 0);

  const isPublic = ev.visibility === "public";
  const procState = String(ev.procurement_state || "none");
  const procStructure = ev.procurement_structure as string | null;
  const vendorAccess = ev.vendor_access as string | null;

  return (
    <div className="mx-auto w-full max-w-4xl px-3 py-6 sm:px-4 sm:py-8">
      <BackLink href="/dashboard/events" label="Back to All Events" className="text-emerald-700" />

      {sp.created && <Alert type="success">Event created. Add food items below.</Alert>}
      {sp.made_public && <Alert type="success">Event is now public. You can configure procurement.</Alert>}
      {sp.item_added && <Alert type="success">Food item added.</Alert>}
      {sp.item_removed && <Alert type="success">Item removed.</Alert>}
      {sp.draft_saved && <Alert type="success">Procurement draft saved.</Alert>}
      {sp.published && <Alert type="success">Published. Eligible vendors have been notified.</Alert>}
      {sp.request_sent && <Alert type="success">Direct request sent to the vendor.</Alert>}
      {sp.suborder_cancelled && <Alert type="success">Suborder cancelled. Other suborders unaffected.</Alert>}
      {sp.error && <Alert type="error">{String(sp.error).replace(/_/g, " ")}</Alert>}

      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="break-words text-xl font-semibold text-forest-deep sm:text-2xl">{ev.event_name}</h1>
            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${isPublic ? "bg-emerald-100 text-emerald-800" : "bg-charcoal/10 text-charcoal"}`}>
              {isPublic ? <><Globe className="h-3 w-3" /> Public</> : <><Lock className="h-3 w-3" /> Private</>}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted">
            <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" />{ev.event_date} {ev.event_time || ""}</span>
            {ev.guest_count && <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" />{ev.guest_count} guests</span>}
            <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{ev.event_location}</span>
          </div>
        </div>
        {ev.event_code && (
          <div className="rounded-xl border border-charcoal/15 bg-cream/40 px-3 py-2 text-right">
            <p className="text-[10px] uppercase tracking-wide text-muted">Event Code</p>
            <p className="font-mono font-bold text-forest-deep">{ev.event_code}</p>
          </div>
        )}
      </div>

      {ev.special_instructions && (
        <p className="mt-3 rounded-2xl border border-charcoal/10 bg-white p-4 text-sm shadow-card">
          <span className="text-xs font-medium text-muted">Instructions: </span>{ev.special_instructions}
        </p>
      )}

      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Food items" value={items.length} icon={ShoppingBag} />
        <Stat label="Requests" value={requests.length} icon={Send} />
        <Stat label="Suborders" value={orders.length} icon={Clock} />
        <Stat label="Confirmed cost" value={formatBDT(totalConfirmed)} icon={Eye} />
      </div>

      {/* Make Public if private */}
      {!isPublic && procState !== "published" && (
        <div className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-4">
          <p className="text-sm text-amber-900">
            <strong>Private Event.</strong> Only you can see it. You can send direct vendor requests below. To publish a public bidding request, make the event public.
          </p>
          <form action={makeEventPublicAction} className="mt-3">
            <input type="hidden" name="event_id" value={id} />
            <button type="submit" className="rounded-xl bg-amber-900 px-4 py-2 text-sm font-medium text-white">
              Make Event Public
            </button>
          </form>
        </div>
      )}

      {/* Food items */}
      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-forest-deep">Food Items</h2>
          {procState === "published" && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">Published</span>}
          {procState === "draft" && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">Draft</span>}
        </div>

        {items.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Add the food items you need for this event.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {items.map((it) => (
              <li key={it.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-charcoal/10 bg-white p-3 text-sm shadow-card">
                <div>
                  <p className="font-medium text-forest-deep">{it.name}</p>
                  <p className="text-xs text-muted">
                    {it.quantity ? `${it.quantity} ${it.unit || ""}` : "quantity TBD"}
                    {it.notes ? ` • ${it.notes}` : ""}
                    {it.eligible_vendor_types?.length ? ` • For: ${it.eligible_vendor_types.map((t: string) => VT_LABEL[t] || t).join(", ")}` : ""}
                  </p>
                </div>
                {procState !== "published" && (
                  <form action={removeEventItemAction}>
                    <input type="hidden" name="item_id" value={it.id} />
                    <input type="hidden" name="event_id" value={id} />
                    <button type="submit" className="rounded-lg border border-red-300 bg-red-50 px-2 py-1 text-xs text-red-700 hover:bg-red-100">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}

        {procState !== "published" && (
          <details className="mt-3 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card">
            <summary className="cursor-pointer text-sm font-medium text-forest">+ Add Food Item</summary>
            <form action={addEventItemAction} className="mt-3 grid gap-3 md:grid-cols-2">
              <input type="hidden" name="event_id" value={id} />
              <div>
                <label className="text-xs font-medium">Item name *</label>
                <input name="name" required placeholder="e.g. Chicken Biryani, Borhani, Dessert" className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-medium">Quantity</label>
                  <input name="quantity" type="number" min={0} className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-medium">Unit</label>
                  <input name="unit" placeholder="persons, kg" className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
                </div>
              </div>
              <div className="md:col-span-2">
                <label className="text-xs font-medium">Special instructions</label>
                <input name="notes" placeholder="e.g. less spicy, jumbo size" className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs font-medium">Eligible vendor types (leave blank for all verified vendors)</label>
                <div className="mt-1 flex flex-wrap gap-2 text-xs">
                  {Object.entries(VT_LABEL).map(([t, label]) => (
                    <label key={t} className="inline-flex items-center gap-1 rounded-lg border border-charcoal/15 px-2 py-1">
                      <input type="checkbox" name="eligible_vendor_types" value={t} /> {label}
                    </label>
                  ))}
                </div>
              </div>
              <div className="md:col-span-2">
                <button type="submit" className="rounded-xl bg-forest px-4 py-2 text-sm font-medium text-white">Add Item</button>
              </div>
            </form>
          </details>
        )}
      </section>

      {/* Procurement config for Public events */}
      {isPublic && procState !== "published" && (
        <section className="mt-10">
          <h2 className="text-lg font-semibold text-forest-deep">Configure Procurement</h2>
          <p className="mt-1 text-xs text-muted">
            For item-by-item offers, choose Item-wise Procurement. Example: one vendor can win biryani while another wins borhani. Then choose whether all eligible vendors or only selected vendors can bid.
          </p>

          {items.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-charcoal/10 bg-white p-4 text-sm text-muted shadow-card">
              Add at least one food item above to configure procurement.
            </p>
          ) : (
            <form action={configureProcurementAction} className="mt-3 space-y-5 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-5">
              <input type="hidden" name="event_id" value={id} />

              <div>
                <label className="text-sm font-medium">Procurement structure *</label>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-charcoal/15 p-3">
                    <input type="radio" name="procurement_structure" value="complete" defaultChecked={procStructure === "complete"} />
                    <span>
                      <span className="block text-sm font-medium">Complete Order</span>
                      <span className="block text-xs text-muted">One vendor supplies everything. Single total price.</span>
                    </span>
                  </label>
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-charcoal/15 p-3">
                    <input type="radio" name="procurement_structure" value="item_wise" defaultChecked={procStructure === "item_wise" || !procStructure} />
                    <span>
                      <span className="block text-sm font-medium">Item-wise Procurement</span>
                      <span className="block text-xs text-muted">Different vendors can bid per item (Biryani from one, Borhani from another).</span>
                    </span>
                  </label>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium">Vendor access *</label>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-charcoal/15 p-3">
                    <input type="radio" name="vendor_access" value="open_all" defaultChecked={vendorAccess === "open_all" || !vendorAccess} />
                    <span>
                      <span className="block text-sm font-medium">Open to All</span>
                      <span className="block text-xs text-muted">All eligible verified vendors can bid.</span>
                    </span>
                  </label>
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-charcoal/15 p-3">
                    <input type="radio" name="vendor_access" value="selected" defaultChecked={vendorAccess === "selected"} />
                    <span>
                      <span className="block text-sm font-medium">Selected Vendors</span>
                      <span className="block text-xs text-muted">Only the vendors you pick below can bid.</span>
                    </span>
                  </label>
                </div>
              </div>

              <details className="rounded-xl border border-charcoal/10 p-3">
                <summary className="cursor-pointer text-sm font-medium">Select vendors (needed if you chose "Selected Vendors")</summary>
                <div className="mt-2 grid max-h-60 gap-2 overflow-y-auto sm:grid-cols-2">
                  {vendors.map((v) => (
                    <label key={v.id} className="flex cursor-pointer items-start gap-2 rounded-lg border border-charcoal/15 p-2 text-xs">
                      <input type="checkbox" name="selected_vendors" value={v.id} />
                      <span>
                        <span className="block font-medium">{v.business_name}</span>
                        <span className="block text-muted">{v.city || ""} • {VT_LABEL[v.business_type] || v.business_type}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </details>

              <div className="flex flex-wrap gap-2 border-t border-charcoal/10 pt-4">
                <button type="submit" name="submit" value="draft" className="rounded-xl border border-charcoal/20 bg-white px-4 py-2 text-sm font-medium hover:bg-gray-50">
                  Save as Draft
                </button>
                <button type="submit" name="submit" value="publish" className="rounded-xl bg-forest px-5 py-2.5 text-sm font-medium text-white">
                  Publish Now
                </button>
              </div>
              <p className="text-xs text-muted">
                Item-wise: vendors submit a separate price for each food item. You can compare offers item by item and award different items to different vendors.
              </p>
            </form>
          )}
        </section>
      )}

      {procState === "published" && publicReq && (
        <section className="mt-8">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-sm text-emerald-900">
              <strong>Procurement published</strong> — {procStructure === "complete" ? "Complete Order" : "Item-wise"} • {vendorAccess === "selected" ? "Selected Vendors" : "Open to All"}.
            </p>
            <Link href={`/dashboard/requests/${publicReq.id}`} className="mt-2 inline-block rounded-xl bg-forest px-4 py-2 text-xs font-medium text-white">
              View Offers
            </Link>
          </div>
        </section>
      )}

      {/* Direct vendor requests */}
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-forest-deep">Direct Requests to Vendors</h2>
        <p className="mt-1 text-xs text-muted">Request specific items from a specific vendor. Event details attach automatically.</p>

        {directReqs.length > 0 && (
          <div className="mt-3 space-y-2">
            {directReqs.map((r) => (
              <Link key={r.id} href={`/dashboard/requests/${r.id}`} className="block rounded-xl border border-charcoal/10 bg-white p-3 text-sm shadow-card hover:border-forest/40">
                <p className="font-medium text-forest-deep">{r.title || "Direct Request"}</p>
                <p className="text-xs text-muted">{(itemsByReq.get(String(r.id))?.length || 0)} item(s) • {customerStatusLabel(r.status)}</p>
              </Link>
            ))}
          </div>
        )}

        {ev.visibility === "private" && procState !== "published" ? (
          <details className="mt-3 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card">
            <summary className="cursor-pointer text-sm font-medium text-forest">+ New Direct Vendor Request</summary>
            <form action={createEventVendorRequestAction} className="mt-3 space-y-3">
              <input type="hidden" name="event_id" value={id} />
              <div>
                <label className="text-xs font-medium">Vendor *</label>
                <select name="vendor_id" required className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm">
                  <option value="">Select a verified vendor</option>
                  {vendors.map((v) => <option key={v.id} value={v.id}>{v.business_name}{v.city ? ` — ${v.city}` : ""}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium">Items — one per line: name | qty | unit | notes</label>
                <textarea name="items_raw" rows={4} required placeholder={"Chicken Biryani | 200 | persons | less spicy\nBorhani | 200 | persons |"} className="mt-1 w-full rounded-xl border border-charcoal/15 p-3 font-mono text-sm" />
              </div>
              <button type="submit" className="rounded-xl bg-forest px-4 py-2 text-sm font-medium text-white">Send Direct Request</button>
            </form>
          </details>
        ) : (
          <p className="mt-3 text-sm text-muted">
            Direct requests are available only for private events before procurement is published.{" "}
            <Link href="/events/new" className="font-medium text-forest underline">Create a private event</Link>
          </p>
        )}
      </section>

      {/* Suborders */}
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-forest-deep">Suborders ({orders.length})</h2>
        {orders.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No orders yet. Accept a quotation to create a suborder.</p>
        ) : (
          <div className="mt-3 space-y-3">
            {orders.map((o) => (
              <div key={o.id} className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-forest-deep">{o.vendors?.business_name || "Vendor"}</p>
                    <p className="text-xs text-muted">#{o.order_number} • {formatBDT(Number(o.grand_total || 0))}</p>
                    <p className="mt-1">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        ["completed","delivered"].includes(String(o.status)) ? "bg-emerald-100 text-emerald-800"
                        : o.status === "cancelled" ? "bg-red-100 text-red-700"
                        : "bg-amber-100 text-amber-800"
                      }`}>{customerStatusLabel(o.status)}</span>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link href={`/orders/${o.id}`} className="rounded-xl border border-charcoal/15 bg-white px-3 py-1.5 text-xs font-medium hover:bg-gray-50">Open</Link>
                    {!["completed","delivered","cancelled"].includes(String(o.status)) && (
                      <form action={cancelSuborderAction}>
                        <input type="hidden" name="order_id" value={o.id} />
                        <input type="hidden" name="event_id" value={id} />
                        <button type="submit" className="inline-flex items-center gap-1 rounded-xl border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100">
                          <XCircle className="h-3.5 w-3.5" /> Cancel
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Alert({ type, children }: { type: "success" | "error"; children: React.ReactNode }) {
  return (
    <div className={`mt-3 rounded-xl border px-3 py-2 text-sm ${type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-700"}`}>
      {children}
    </div>
  );
}

function Stat({ label, value, icon: Icon }: { label: string; value: string | number; icon: any }) {
  return (
    <div className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted">{label}</span>
        <Icon className="h-4 w-4 text-forest" />
      </div>
      <p className="mt-2 text-lg font-bold text-forest-deep">{value}</p>
    </div>
  );
}