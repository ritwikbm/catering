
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
  Plus,
  ClipboardList,
  Clock3,
  ShoppingBag,
  Sparkles,
  MapPin,
  Users,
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

  const roleList: string[] = ((roles ?? []) as any[]).map((r) =>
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
      .select(
        "id, title, event_type, event_date, guest_count, status, created_at"
      )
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
      .select(
        "id, order_number, status, grand_total, event_date, vendors(business_name)"
      )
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

  const displayName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split("@")[0] ||
    "there";

  const firstName = String(displayName).trim().split(/\s+/)[0];

  const actionCards = [
    {
      href: "/vendors.ts",
      eyebrow: "EXPLORE",
      title: "Browse & Order",
      description:
        "Explore caterers, discover menus and order the food you love.",
      icon: Search,
      featured: true,
    },
    {
      href: "/quote?mode=direct",
      eyebrow: "MAKE IT YOURS",
      title: "Custom Menu",
      description:
        "Tell a caterer exactly what you need and request a tailored quote.",
      icon: UtensilsCrossed,
      featured: false,
    },
    {
      href: "/quote?mode=public",
      eyebrow: "COMPARE OPTIONS",
      title: "Get Multiple Offers",
      description:
        "Share your event requirements and compare catering proposals.",
      icon: Megaphone,
      featured: false,
    },
  ];

  return (
    <main className="mx-auto w-full max-w-[1180px] space-y-7 pb-5 sm:space-y-9">
      {/* Welcome */}
      <section className="relative overflow-hidden rounded-[22px] bg-[#263A30] px-5 py-7 text-white shadow-[0_12px_35px_rgba(38,58,48,0.12)] sm:rounded-[26px] sm:px-9 sm:py-10">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border border-white/[0.08]" />
        <div className="pointer-events-none absolute -right-2 -top-12 h-48 w-48 rounded-full border border-white/[0.08]" />
        <div className="pointer-events-none absolute -bottom-24 right-32 h-48 w-48 rounded-full bg-[#B96748]/20 blur-3xl" />

        <div className="relative max-w-2xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#E8C5A8]">
            <Sparkles className="h-3.5 w-3.5" />
            Your catering workspace
          </div>

          <h1 className="text-[27px] font-semibold leading-tight tracking-[-0.045em] sm:text-[38px]">
            Welcome back, {firstName}.
          </h1>

          <p className="mt-3 max-w-lg text-[13px] leading-6 text-white/65 sm:text-[15px]">
            Good food makes every gathering better. What are you planning
            today?
          </p>

          <div className="mt-6 flex flex-col gap-2.5 sm:mt-7 sm:flex-row sm:flex-wrap sm:gap-3">
            <Link
              href="/vendors.ts"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#E8C5A8] px-5 py-3 text-[13px] font-semibold text-[#263A30] transition-colors hover:bg-[#F0D4BD] active:scale-[0.98]"
            >
              Explore caterers
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/events/new"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/20 px-5 py-3 text-[13px] font-medium text-white transition-colors hover:bg-white/10 active:scale-[0.98]"
            >
              <Plus className="h-4 w-4" />
              Plan an event
            </Link>
          </div>
        </div>
      </section>

      {/* Main actions */}
      <section>
        <div className="mb-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#B96748]">
            GET STARTED
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#263A30] sm:text-[23px]">
            What would you like to do?
          </h2>
          <p className="mt-1 text-[13px] leading-5 text-[#89847C]">
            Choose the way you want to arrange your catering.
          </p>
        </div>

        <div className="grid gap-3 sm:gap-4 md:grid-cols-3">
          {actionCards.map((card) => {
            const Icon = card.icon;

            return (
              <Link
                key={card.href}
                href={card.href}
                className={`group relative flex min-h-[174px] flex-col overflow-hidden rounded-[20px] border p-5 transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_14px_35px_rgba(38,58,48,0.09)] active:scale-[0.99] sm:min-h-[208px] sm:rounded-[22px] sm:p-6 ${
                  card.featured
                    ? "border-[#D8E2D9] bg-[#F0F5F0]"
                    : "border-[#EEE7DE] bg-white hover:border-[#D8C6B4]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-bold tracking-[0.16em] text-[#A69D91]">
                    {card.eyebrow}
                  </span>

                  <span
                    className={`grid h-10 w-10 place-items-center rounded-xl ${
                      card.featured
                        ? "bg-[#263A30] text-[#E8C5A8]"
                        : "bg-[#F6F1EA] text-[#B96748]"
                    }`}
                  >
                    <Icon className="h-[19px] w-[19px]" strokeWidth={1.8} />
                  </span>
                </div>

                <div className="mt-auto pt-6 sm:pt-7">
                  <h3 className="text-[16px] font-semibold tracking-tight text-[#263A30] sm:text-[17px]">
                    {card.title}
                  </h3>
                  <p className="mt-2 max-w-[290px] text-[12px] leading-[1.7] text-[#89847C]">
                    {card.description}
                  </p>
                </div>

                <ArrowRight className="absolute bottom-5 right-5 h-4 w-4 text-[#B96748] opacity-70 transition-all duration-200 group-hover:translate-x-1 group-hover:opacity-100 sm:bottom-6 sm:right-6" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* Quick links */}
      <section>
        <div className="mb-2.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#A69D91]">
            YOUR SHORTCUTS
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <QuickLink href="/packages" icon={<Package className="h-4 w-4" />}>
            Fixed packages
          </QuickLink>

          <QuickLink
            href="/dashboard/events"
            icon={<CalendarDays className="h-4 w-4" />}
          >
            My events
          </QuickLink>

          <QuickLink
            href="/messages"
            icon={<MessageSquare className="h-4 w-4" />}
            count={unreadMessages}
          >
            Messages
          </QuickLink>

          <QuickLink
            href="/notifications"
            icon={<Bell className="h-4 w-4" />}
            count={unreadNotifications}
          >
            Notifications
          </QuickLink>
        </div>
      </section>

      {/* Requests */}
      <section>
        <SectionHeading
          icon={<ClipboardList className="h-[17px] w-[17px]" />}
          title="Catering Requests"
          description="Keep track of the offers you have requested."
        />

        {requests.length === 0 ? (
          <EmptySection
            icon={<ClipboardList className="h-5 w-5" />}
            title="No catering requests yet"
            description="When you request a custom menu or compare offers, your requests will appear here."
            actionHref="/quote"
            actionLabel="Create a request"
          />
        ) : (
          <div className="overflow-hidden rounded-[18px] border border-[#EEE7DE] bg-white sm:rounded-[20px]">
            {requests.map((request, index) => (
              <Link
                key={request.id}
                href={`/dashboard/requests/${request.id}`}
                className={`group flex min-h-[76px] items-center justify-between gap-3 px-3.5 py-3.5 transition-colors hover:bg-[#FCFAF7] active:bg-[#F6F1EA] sm:px-5 sm:py-4 ${
                  index !== 0 ? "border-t border-[#F0EBE4]" : ""
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#F6F1EA] text-[#B96748]">
                    <ClipboardList className="h-[18px] w-[18px]" />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-[#263A30]">
                      {request.title ||
                        `${request.event_type || "Catering"} request`}
                    </p>

                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#89847C]">
                      {request.event_date && <span>{request.event_date}</span>}
                      {request.guest_count ? (
                        <span>{request.guest_count} guests</span>
                      ) : null}
                      <span>{customerStatusLabel(request.status)}</span>
                    </p>
                  </div>
                </div>

                <ArrowRight className="h-4 w-4 shrink-0 text-[#B7AEA2] transition-all group-hover:translate-x-1 group-hover:text-[#B96748]" />
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Orders */}
      <section id="orders">
        <SectionHeading
          icon={<ShoppingBag className="h-[17px] w-[17px]" />}
          title="Your Orders"
          description="Your confirmed and ongoing catering orders."
        />

        {orders.length === 0 ? (
          <EmptySection
            icon={<ShoppingBag className="h-5 w-5" />}
            title="Your orders will appear here"
            description="Browse caterers and packages to place your first order."
            actionHref="/packages"
            actionLabel="Explore packages"
            secondary
          />
        ) : (
          <div className="overflow-hidden rounded-[18px] border border-[#EEE7DE] bg-white sm:rounded-[20px]">
            {orders.map((order, index) => (
              <Link
                key={order.id}
                href={`/orders/${order.id}`}
                className={`group flex min-h-[82px] items-center justify-between gap-3 px-3.5 py-3.5 transition-colors hover:bg-[#FCFAF7] active:bg-[#F6F1EA] sm:px-5 sm:py-4 ${
                  index !== 0 ? "border-t border-[#F0EBE4]" : ""
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#F0F5F0] text-[#365B45]">
                    <Package className="h-[18px] w-[18px]" />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-[#263A30]">
                      Order #{order.order_number}
                    </p>
                    <p className="mt-1 truncate text-[11px] text-[#89847C]">
                      {order.vendors?.business_name || "Caterer"}
                      {order.event_date ? ` · ${order.event_date}` : ""}
                    </p>
                    <p className="mt-1 text-[10px] text-[#89847C] sm:hidden">
                      {customerStatusLabel(order.status)}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <p className="text-[12px] font-semibold text-[#263A30] sm:text-[13px]">
                    {formatBDT(Number(order.grand_total || 0))}
                  </p>
                  <p className="mt-1 hidden text-[10px] text-[#89847C] sm:block">
                    {customerStatusLabel(order.status)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Events */}
      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <SectionHeading
            icon={<CalendarDays className="h-[17px] w-[17px]" />}
            title="Your Events"
            description="Events you have created and are planning."
          />

          <Link
            href="/dashboard/events"
            className="inline-flex min-h-10 shrink-0 items-center gap-1 text-[11px] font-semibold text-[#A45D41] transition-colors hover:text-[#263A30] sm:text-xs"
          >
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {events.length === 0 ? (
          <EmptySection
            icon={<CalendarDays className="h-5 w-5" />}
            title="No events created yet"
            description="Create an event whenever you are ready to start planning."
            actionHref="/events/new"
            actionLabel="Create an event"
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {events.map((event) => (
              <Link
                key={event.id}
                href={`/events/${event.id}`}
                className="group rounded-[18px] border border-[#EEE7DE] bg-white p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D8C6B4] hover:shadow-[0_10px_28px_rgba(38,58,48,0.06)] active:bg-[#FCFAF7] sm:rounded-[20px] sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold text-[#263A30]">
                      {event.event_name}
                    </p>
                    <p className="mt-2 text-[11px] text-[#89847C]">
                      {event.event_date}
                    </p>
                  </div>

                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#F6F1EA] text-[#B96748]">
                    <CalendarDays className="h-4 w-4" />
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-[#F0EBE4] pt-3 text-[11px] text-[#89847C]">
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {event.guest_count} guests
                  </span>

                  {event.event_location && (
                    <span className="inline-flex min-w-0 items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span className="max-w-[180px] truncate">
                        {event.event_location}
                      </span>
                    </span>
                  )}

                  <ArrowRight className="ml-auto h-4 w-4 text-[#B7AEA2] transition-all group-hover:translate-x-1 group-hover:text-[#B96748]" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <div className="flex items-center justify-center gap-2 pb-2 pt-1 text-center text-[10px] leading-5 text-[#A69D91] sm:text-[11px]">
        <Clock3 className="h-3.5 w-3.5 shrink-0" />
        Your workspace is updated as your requests and orders progress.
      </div>
    </main>
  );
}

function SectionHeading({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-4 min-w-0">
      <div className="flex items-center gap-2">
        <span className="shrink-0 text-[#B96748]">{icon}</span>
        <h2 className="text-[17px] font-semibold tracking-tight text-[#263A30] sm:text-lg">
          {title}
        </h2>
      </div>
      <p className="mt-1 text-[11px] leading-5 text-[#89847C] sm:text-xs">
        {description}
      </p>
    </div>
  );
}

function QuickLink({
  href,
  icon,
  count,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  count?: number | null;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#EEE7DE] bg-white px-3.5 py-2 text-[11px] font-medium text-[#68665F] transition-colors hover:border-[#D8C6B4] hover:bg-[#FAF7F2] active:bg-[#F6F1EA] sm:px-4 sm:text-xs"
    >
      <span className="text-[#B96748]">{icon}</span>
      {children}
      {typeof count === "number" && count > 0 && (
        <span className="rounded-full bg-[#C86B4A] px-1.5 py-0.5 text-[10px] text-white">
          {count}
        </span>
      )}
    </Link>
  );
}

function EmptySection({
  icon,
  title,
  description,
  actionHref,
  actionLabel,
  secondary = false,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionHref: string;
  actionLabel: string;
  secondary?: boolean;
}) {
  return (
    <div className="rounded-[18px] border border-dashed border-[#DED5C9] bg-white px-5 py-7 text-center sm:rounded-[20px] sm:px-6 sm:py-8">
      <div className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-[#F6F1EA] text-[#B96748]">
        {icon}
      </div>

      <p className="mt-3 text-sm font-semibold text-[#263A30]">{title}</p>

      <p className="mx-auto mt-1 max-w-sm text-[11px] leading-5 text-[#89847C] sm:text-xs">
        {description}
      </p>

      <Link
        href={actionHref}
        className={`mt-4 inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors active:scale-[0.98] ${
          secondary
            ? "border border-[#DED5C9] text-[#263A30] hover:bg-[#F6F1EA]"
            : "bg-[#263A30] text-white hover:bg-[#1B3026]"
        }`}
      >
        {actionLabel}
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
