import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Search,
  Package,
  UtensilsCrossed,
  Megaphone,
  CalendarDays,
  MessageSquare,
  Bell,
  ArrowRight,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";
import { customerStatusLabel } from "@/lib/status-labels";

export const dynamic = "force-dynamic";

export default async function CustomerDashboardPage() {
  const supabase: any = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [
    { data: requestsRaw },
    { data: eventsRaw },
    { data: ordersRaw },
    { count: unreadMessages },
    { count: unreadNotifications },
  ] = await Promise.all([
    supabase
      .from("quotation_requests")
      .select("id, title, event_type, event_date, guest_count, status, created_at")
      .eq("customer_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("events")
      .select("id, event_name, event_date, guest_count, event_location")
      .eq("customer_id", user.id)
      .order("event_date", { ascending: true })
      .limit(5),
    supabase
      .from("orders")
      .select("id, order_number, status, grand_total, event_date, vendors(business_name)")
      .eq("customer_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("recipient_id", user.id),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("is_read", false),
  ]);

  const requests: any[] = (requestsRaw ?? []) as any[];
  const events: any[] = (eventsRaw ?? []) as any[];
  const orders: any[] = (ordersRaw ?? []) as any[];

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8">
      <div>
        <h1 className="text-2xl font-semibold text-forest-deep md:text-3xl">
          What would you like to do?
        </h1>
        <p className="mt-1 text-sm text-muted">
          Start with one simple step. You can always come back and edit.
        </p>
      </div>

      {/* 3 simple primary actions */}
      <div className="grid gap-4 md:grid-cols-3">
        <Link
          href="/caterers"
          className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card hover:border-forest/40 transition"
        >
          <Search className="h-5 w-5 text-forest" />
          <p className="mt-3 font-semibold text-forest-deep">
            Browse Menus & Order
          </p>
          <p className="mt-1 text-xs text-muted">
            Explore catering menus, choose your favourite food, and place an order.
          </p>
        </Link>

        <Link
          href="/quote?mode=direct"
          className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card hover:border-forest/40 transition"
        >
          <UtensilsCrossed className="h-5 w-5 text-forest" />
          <p className="mt-3 font-semibold text-forest-deep">
            Request a Custom Menu
          </p>
          <p className="mt-1 text-xs text-muted">
            Tell one caterer what you need. They will prepare a quotation for you.
          </p>
        </Link>

        <Link
          href="/quote?mode=public"
          className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card hover:border-forest/40 transition"
        >
          <Megaphone className="h-5 w-5 text-forest" />
          <p className="mt-3 font-semibold text-forest-deep">
            Compare Catering Offers
          </p>
          <p className="mt-1 text-xs text-muted">
            Tell us about your event and receive offers from catering businesses.
          </p>
        </Link>
      </div>

      {/* Quick links */}
      <div className="flex flex-wrap gap-2">
        <Link
          href="/packages"
          className="inline-flex items-center gap-2 rounded-xl border border-charcoal/15 bg-white px-4 py-2 text-xs font-medium hover:bg-gray-50"
        >
          <Package className="h-4 w-4" /> Fixed Packages
        </Link>
        <Link
          href="/events/new"
          className="inline-flex items-center gap-2 rounded-xl border border-charcoal/15 bg-white px-4 py-2 text-xs font-medium hover:bg-gray-50"
        >
          <CalendarDays className="h-4 w-4" /> Plan Multi-Vendor Event
        </Link>
        <Link
          href="/messages"
          className="inline-flex items-center gap-2 rounded-xl border border-charcoal/15 bg-white px-4 py-2 text-xs font-medium hover:bg-gray-50"
        >
          <MessageSquare className="h-4 w-4" /> Messages
          {typeof unreadMessages === "number" && unreadMessages > 0 && (
            <span className="rounded-full bg-terracotta px-1.5 text-[10px] text-white">
              {unreadMessages}
            </span>
          )}
        </Link>
        <Link
          href="/notifications"
          className="inline-flex items-center gap-2 rounded-xl border border-charcoal/15 bg-white px-4 py-2 text-xs font-medium hover:bg-gray-50"
        >
          <Bell className="h-4 w-4" /> Notifications
          {typeof unreadNotifications === "number" && unreadNotifications > 0 && (
            <span className="rounded-full bg-terracotta px-1.5 text-[10px] text-white">
              {unreadNotifications}
            </span>
          )}
        </Link>
      </div>

      {/* Requests */}
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-forest-deep">
            Your Catering Requests
          </h2>
        </div>
        {requests.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-charcoal/10 bg-white p-6 text-sm text-muted shadow-card">
            You have not requested any catering offers yet. Choose one of the
            options above to start.
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            {requests.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card"
              >
                <div>
                  <p className="font-medium text-forest-deep">
                    {r.title || `${r.event_type || "Catering"} request`}
                  </p>
                  <p className="text-xs text-muted">
                    {r.event_date ? `${r.event_date} • ` : ""}
                    {r.guest_count ? `${r.guest_count} guests • ` : ""}
                    {customerStatusLabel(r.status)}
                  </p>
                </div>
                <Link
                  href={`/dashboard/requests/${r.id}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 underline"
                >
                  View offers <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Orders */}
      <section id="orders">
        <h2 className="text-lg font-semibold text-forest-deep">
          Your Orders
        </h2>
        {orders.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-charcoal/10 bg-white p-6 text-sm text-muted shadow-card">
            Your upcoming catering orders will appear here.
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            {orders.map((o) => (
              <div
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card"
              >
                <div>
                  <p className="font-medium text-forest-deep">
                    #{o.order_number} — {o.vendors?.business_name || "Caterer"}
                  </p>
                  <p className="text-xs text-muted">
                    {o.event_date ? `${o.event_date} • ` : ""}
                    {formatBDT(Number(o.grand_total || 0))} •{" "}
                    {customerStatusLabel(o.status)}
                  </p>
                </div>
                <Link
                  href={`/orders/${o.id}`}
                  className="text-xs font-medium text-emerald-700 underline"
                >
                  Open order
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Events */}
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-forest-deep">
            Your Events
          </h2>
          <Link
            href="/dashboard/events"
            className="text-xs text-emerald-700 underline"
          >
            View all events
          </Link>
        </div>
        {events.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-charcoal/10 bg-white p-6 text-sm text-muted shadow-card">
            You haven&apos;t created an event yet.{" "}
            <Link href="/events/new" className="underline text-emerald-700">
              Create your first event
            </Link>
          </div>
        ) : (
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card"
              >
                <p className="font-medium text-forest-deep">{ev.event_name}</p>
                <p className="text-xs text-muted">
                  {ev.event_date} • {ev.guest_count} guests • {ev.event_location}
                </p>
                <Link
                  href={`/events/${ev.id}`}
                  className="mt-3 inline-block text-xs font-medium text-emerald-700 underline"
                >
                  Open event dashboard
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}