
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Search,
  Package,
  CalendarDays,
  MessageSquare,
  Bell,
  ArrowRight,
  Plus,
  ClipboardList,
  ShoppingBag,
  MapPin,
  Users,
  Utensils,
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

  const [{ data: roles }, { data: vm }, { data: isAdmin }] =
    await Promise.all([
      supabase.from("user_roles").select("role").eq("user_id", user.id),
      supabase
        .from("vendor_members")
        .select("vendor_id")
        .eq("user_id", user.id)
        .eq("is_active", true)
        .maybeSingle(),
      supabase.rpc("is_admin"),
    ]);

  const roleList: string[] = (roles ?? []).map((r: any) =>
    String(r.role || "")
  );

  if (!isAdmin && vm?.vendor_id && !roleList.includes("customer")) {
    redirect("/vendor/dashboard");
  }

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

  const requests: any[] = requestsRaw ?? [];
  const events: any[] = eventsRaw ?? [];
  const orders: any[] = ordersRaw ?? [];

  const displayName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split("@")[0] ||
    "there";

  const firstName = String(displayName).trim().split(/\s+/)[0];
  const hasActivity =
    requests.length > 0 || orders.length > 0 || events.length > 0;

  return (
    <main className="mx-auto w-full max-w-5xl space-y-8 pb-5 sm:space-y-10">
      {/* Welcome and primary actions */}
      <section className="border-b border-[#EAE4DB] pb-6 sm:pb-7">
        <p className="text-xs font-medium text-[#89847C]">
          YOUR CATERHUB ACCOUNT
        </p>

        <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.045em] text-[#263A30] sm:text-[32px]">
              Hello, {firstName}.
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-[#77746E]">
              {hasActivity
                ? "Here’s what’s happening with your catering plans."
                : "Find a caterer, plan an event, or request offers for your next gathering."}
            </p>
          </div>

          <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:flex-wrap">
            <Link
              href="/caterers"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#263A30] px-4 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#1B3026] sm:w-auto"
            >
              <Search className="h-4 w-4" />
              Find caterers
            </Link>
            <Link
              href="/events/new"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#DED5C9] bg-white px-4 py-3 text-xs font-semibold text-[#39483D] transition-colors hover:bg-[#F6F2EC] sm:w-auto"
            >
              <Plus className="h-4 w-4" />
              Plan an event
            </Link>
          </div>
        </div>
      </section>

      {/* Simple service shortcuts */}
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#263A30]">
            Arrange your catering
          </h2>
          <Link
            href="/caterers"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#A45D41] hover:text-[#263A30]"
          >
            Explore <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <ActionLink
            href="/caterers"
            icon={<Search className="h-5 w-5" />}
            title="Browse caterers"
            description="Explore businesses and their menus."
          />
          <ActionLink
            href="/quote?mode=direct"
            icon={<Utensils className="h-5 w-5" />}
            title="Request a custom menu"
            description="Choose a caterer and request a tailored quote."
          />
          <ActionLink
            href="/quote?mode=public"
            icon={<ClipboardList className="h-5 w-5" />}
            title="Compare multiple offers"
            description="Share your requirements with caterers."
          />
        </div>
      </section>

      {/* Requests */}
      <section>
        <SectionHeading
          title="Catering requests"
          description="Quotes and proposals you have requested."
          href="/dashboard/activity"
          linkLabel="View activity"
        />

        {requests.length === 0 ? (
          <EmptySection
            title="No requests yet"
            description="When you request a custom menu or compare offers, your requests will appear here."
            actionHref="/quote"
            actionLabel="Create a request"
          />
        ) : (
          <div className="divide-y divide-[#F0EBE4] overflow-hidden rounded-xl border border-[#EAE4DB] bg-white">
            {requests.map((request) => (
              <Link
                key={request.id}
                href={`/dashboard/requests/${request.id}`}
                className="group flex min-h-[76px] min-w-0 items-center justify-between gap-3 px-3.5 py-3.5 transition-colors hover:bg-[#FCFAF7] sm:px-5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#263A30]">
                    {request.title ||
                      `${request.event_type || "Catering"} request`}
                  </p>
                  <p className="mt-1 flex flex-wrap gap-x-2 text-xs text-[#89847C]">
                    {request.event_date && <span>{request.event_date}</span>}
                    {request.guest_count ? (
                      <span>{request.guest_count} guests</span>
                    ) : null}
                    <span>{customerStatusLabel(request.status)}</span>
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#B7AEA2] transition-transform group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Orders */}
      <section>
        <SectionHeading
          title="Your orders"
          description="Confirmed and ongoing catering orders."
          href="/dashboard/activity"
          linkLabel="View activity"
        />

        {orders.length === 0 ? (
          <EmptySection
            title="No orders yet"
            description="Orders you place with caterers will be listed here."
            actionHref="/caterers"
            actionLabel="Find a caterer"
          />
        ) : (
          <div className="divide-y divide-[#F0EBE4] overflow-hidden rounded-xl border border-[#EAE4DB] bg-white">
            {orders.map((order) => (
              <Link
                key={order.id}
                href={`/orders/${order.id}`}
                className="group flex min-h-[76px] items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-[#FCFAF7] sm:px-5"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#F0F4EF] text-[#42614A]">
                    <ShoppingBag className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#263A30]">
                      Order #{order.order_number}
                    </p>
                    <p className="mt-1 truncate text-xs text-[#89847C]">
                      {order.vendors?.business_name || "Caterer"}
                      {order.event_date ? ` · ${order.event_date}` : ""}
                    </p>
                    <p className="mt-1 text-[11px] text-[#77746E]">
                      {customerStatusLabel(order.status)}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <p className="text-sm font-semibold text-[#263A30]">
                    {formatBDT(Number(order.grand_total || 0))}
                  </p>
                  <ArrowRight className="ml-auto mt-1 h-3.5 w-3.5 text-[#B7AEA2] transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Events */}
      <section>
        <SectionHeading
          title="Your events"
          description="Events you have created and are planning."
          href="/dashboard/events"
          linkLabel="View all"
        />

        {events.length === 0 ? (
          <EmptySection
            title="No events created yet"
            description="Create an event to organise catering for a wedding, party, or gathering."
            actionHref="/events/new"
            actionLabel="Create an event"
          />
        ) : (
          <div className="divide-y divide-[#F0EBE4] overflow-hidden rounded-xl border border-[#EAE4DB] bg-white">
            {events.map((event) => (
              <Link
                key={event.id}
                href={`/events/${event.id}`}
                className="group flex min-h-[76px] items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-[#FCFAF7] sm:px-5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#263A30]">
                    {event.event_name}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#89847C]">
                    <span>{event.event_date}</span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {event.guest_count} guests
                    </span>
                    {event.event_location && (
                      <span className="inline-flex min-w-0 items-center gap-1">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">{event.event_location}</span>
                      </span>
                    )}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#B7AEA2] transition-transform group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Account shortcuts */}
      <section className="border-t border-[#EAE4DB] pt-5">
        <div className="flex flex-wrap gap-2 text-xs text-[#77746E]">
          <Link
            href="/messages"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 hover:bg-white hover:text-[#263A30]"
          >
            <MessageSquare className="h-4 w-4" />
            Messages
            {Number(unreadMessages || 0) > 0 && (
              <span className="rounded-full bg-[#C86B4A] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                {unreadMessages}
              </span>
            )}
          </Link>

          <Link
            href="/notifications"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 hover:bg-white hover:text-[#263A30]"
          >
            <Bell className="h-4 w-4" />
            Notifications
            {Number(unreadNotifications || 0) > 0 && (
              <span className="rounded-full bg-[#C86B4A] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                {unreadNotifications}
              </span>
            )}
          </Link>

          <Link
            href="/packages"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 hover:bg-white hover:text-[#263A30]"
          >
            <Package className="h-4 w-4" />
            Fixed packages
          </Link>
        </div>
      </section>
    </main>
  );
}

function ActionLink({
  href,
  icon,
  title,
  description,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="group flex min-h-[112px] items-start gap-3 rounded-xl border border-[#EAE4DB] bg-white p-4 transition-colors hover:border-[#D8C6B4] hover:bg-[#FDFBF8] active:bg-[#F6F2EC]"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#F4F0E9] text-[#A45D41]">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-[#263A30]">
          {title}
        </span>
        <span className="mt-1 block text-xs leading-5 text-[#89847C]">
          {description}
        </span>
      </span>
      <ArrowRight className="ml-auto mt-1 h-4 w-4 shrink-0 text-[#B7AEA2] transition-transform group-hover:translate-x-1" />
    </Link>
  );
}

function SectionHeading({
  title,
  description,
  href,
  linkLabel,
}: {
  title: string;
  description: string;
  href: string;
  linkLabel: string;
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-[#263A30]">{title}</h2>
        <p className="mt-1 text-xs leading-5 text-[#89847C]">{description}</p>
      </div>
      <Link
        href={href}
        className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#A45D41] hover:text-[#263A30]"
      >
        {linkLabel}
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

function EmptySection({
  title,
  description,
  actionHref,
  actionLabel,
}: {
  title: string;
  description: string;
  actionHref: string;
  actionLabel: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-[#DED5C9] bg-white px-5 py-7 text-center">
      <p className="text-sm font-semibold text-[#263A30]">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-[#89847C]">
        {description}
      </p>
      <Link
        href={actionHref}
        className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#263A30] px-4 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#1B3026]"
      >
        {actionLabel}
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
