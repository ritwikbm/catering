
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  Users,
  Store,
  ShieldCheck,
  FileText,
  CalendarDays,
  AlertTriangle,
  Activity,
  ClipboardList,
  CheckCircle2,
  ArrowRight,
  Clock3,
  ShoppingBag,
  UserRound,
  Settings,
  ExternalLink,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const supabase: any = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: isAdmin } = await supabase.rpc("is_admin");

  if (!isAdmin) redirect("/dashboard");

  const [
    { count: customersCount },
    { count: vendorsCount },
    { count: pendingVendors },
    { count: incompleteVendors },
    { count: ordersCount },
    { count: pendingOrders },
    { count: completedOrders },
    { count: requestsCount },
    { count: eventsCount },
    { count: disputesCount },
    { data: recentOrders },
    { data: recentVendors, error: recentVendorError },
    { data: recentActivity },
  ] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),

    supabase.from("vendors").select("id", { count: "exact", head: true }),

    supabase
      .from("vendors")
      .select("id", { count: "exact", head: true })
      .in("status", ["submitted", "pending", "pending_verification", "under_review", "action_required"]),

    supabase.from("vendors").select("id", { count: "exact", head: true }).eq("status", "draft"),

    supabase.from("orders").select("id", { count: "exact", head: true }),

    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("status", "awaiting_confirmation"),

    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .in("status", ["completed", "delivered"]),

    supabase
      .from("quotation_requests")
      .select("id", { count: "exact", head: true }),

    supabase.from("events").select("id", { count: "exact", head: true }),

    supabase
      .from("disputes")
      .select("id", { count: "exact", head: true })
      .neq("status", "closed"),

    supabase
      .from("orders")
      .select(
        "id, order_number, status, grand_total, created_at, vendors(business_name)"
      )
      .order("created_at", { ascending: false })
      .limit(6),

    supabase
      .from("vendors")
      .select("id, business_name, city, status, created_at")
      .order("created_at", { ascending: false })
      .limit(6),

    supabase
      .from("audit_logs")
      .select("id, activity_type, description, created_at")
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  const stats = [
    {
      label: "Total users",
      value: customersCount ?? 0,
      href: "/admin/users.ts",
      icon: Users,
      color: "green",
    },
    {
      label: "Registered vendors",
      value: vendorsCount ?? "—",
      href: "/admin/registrations.ts",
      icon: Store,
      color: "green",
    },
    {
      label: "Pending verification",
      value: pendingVendors ?? "—",
      href: "/admin/verifications",
      icon: ShieldCheck,
      color: "amber",
    },
    {
      label: "Incomplete vendor applications",
      value: incompleteVendors ?? "—",
      href: "/admin/verifications?filter=draft",
      icon: Store,
      color: "amber",
    },
    {
      label: "Total orders",
      value: ordersCount ?? 0,
      href: "/admin/orders.ts",
      icon: ShoppingBag,
      color: "green",
    },
    {
      label: "Awaiting confirmation",
      value: pendingOrders ?? 0,
      href: "/admin/confirmations.ts",
      icon: Clock3,
      color: "amber",
    },
    {
      label: "Completed orders",
      value: completedOrders ?? 0,
      href: "/admin/orders.ts",
      icon: CheckCircle2,
      color: "green",
    },
    {
      label: "Catering requests",
      value: requestsCount ?? 0,
      href: "/admin/quotations.ts",
      icon: FileText,
      color: "green",
    },
    {
      label: "Events",
      value: eventsCount ?? 0,
      href: "/admin/events.ts",
      icon: CalendarDays,
      color: "green",
    },
    {
      label: "Open disputes",
      value: disputesCount ?? 0,
      href: "/admin/disputes.ts",
      icon: AlertTriangle,
      color: "red",
    },
  ];

  const priorityStats = [
    {
      label: "Vendor verification",
      value: pendingVendors ?? "—",
      href: "/admin/verifications",
      icon: ShieldCheck,
      description: "Businesses waiting for review",
    },
    {
      label: "Incomplete vendor applications",
      value: incompleteVendors ?? "—",
      href: "/admin/verifications?filter=draft",
      icon: Store,
      description: "New vendor accounts not yet submitted",
    },
    {
      label: "Order confirmations",
      value: pendingOrders ?? 0,
      href: "/admin/confirmations.ts",
      icon: ClipboardList,
      description: "Orders awaiting confirmation",
    },
    {
      label: "Open disputes",
      value: disputesCount ?? 0,
      href: "/admin/disputes.ts",
      icon: AlertTriangle,
      description: "Cases requiring attention",
    },
  ];

  const statColor = (color: string) => {
    if (color === "amber") return "bg-[#FFF5E8] text-[#A56D2E]";
    if (color === "red") return "bg-[#FBEDED] text-[#B24D4D]";
    return "bg-[#EDF3ED] text-[#41694B]";
  };

  return (
    <main className="mx-auto w-full min-w-0 max-w-[1240px] space-y-7 px-4 pb-8 pt-5 sm:space-y-8 sm:px-6 sm:py-8 lg:px-8">
      {/* Header */}
      <section className="relative isolate overflow-hidden rounded-[22px] bg-[#263A30] px-5 py-6 text-white shadow-[0_12px_35px_rgba(38,58,48,0.10)] sm:rounded-[26px] sm:px-9 sm:py-9">
        <div className="pointer-events-none absolute -right-16 -top-24 -z-10 h-64 w-64 rounded-full border border-white/[0.08]" />
        <div className="pointer-events-none absolute -right-2 -top-12 -z-10 h-48 w-48 rounded-full border border-white/[0.08]" />
        <div className="pointer-events-none absolute -bottom-24 right-32 -z-10 h-48 w-48 rounded-full bg-[#B96748]/20 blur-3xl" />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="mb-4 inline-flex max-w-full items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.13em] text-[#E8C5A8] sm:text-[10px] sm:tracking-[0.16em]">
              <Settings className="h-3.5 w-3.5 shrink-0" />
              Platform administration
            </div>

            <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.045em] sm:text-[37px]">
              Admin Control Center
            </h1>

            <p className="mt-3 max-w-xl text-[13px] leading-6 text-white/70 sm:text-sm">
              Monitor CaterHub operations, manage businesses, oversee orders
              and keep the marketplace running smoothly.
            </p>
          </div>

          <div className="inline-flex min-h-10 w-fit max-w-full items-center gap-2 rounded-xl border border-white/15 bg-white/[0.08] px-3.5 py-2.5 text-[11px] text-white/75 sm:text-xs">
            <Activity className="h-4 w-4 shrink-0 text-[#A8D5B3]" />
            Live database overview
          </div>
        </div>
      </section>

      {/* Priority actions */}
      <section className="min-w-0">
        <div className="mb-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#B96748]">
            NEEDS ATTENTION
          </p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#263A30] sm:text-xl">
            Operational priorities
          </h2>
          <p className="mt-1 text-[13px] leading-5 text-[#89847C] sm:text-sm">
            Items that may require administrative action.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {priorityStats.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.label}
                href={item.href}
                className="group flex min-h-[104px] min-w-0 items-center gap-3 rounded-[18px] border border-[#EEE7DE] bg-white p-4 transition-all duration-200 hover:border-[#D8C6B4] hover:shadow-[0_10px_28px_rgba(38,58,48,0.06)] active:scale-[0.99] sm:gap-4 sm:rounded-[19px]"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#F6F1EA] text-[#B96748]">
                  <Icon className="h-[19px] w-[19px]" />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-medium text-[#89847C]">
                    {item.label}
                  </span>
                  <span className="mt-0.5 block text-2xl font-semibold tracking-tight text-[#263A30]">
                    {item.value}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-4 text-[#A69D91]">
                    {item.description}
                  </span>
                </span>

                <ArrowRight className="h-4 w-4 shrink-0 text-[#B7AEA2] transition-all group-hover:translate-x-1 group-hover:text-[#B96748]" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* Metrics */}
      <section className="min-w-0">
        <div className="mb-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#B96748]">
            PLATFORM OVERVIEW
          </p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#263A30] sm:text-xl">
            Marketplace at a glance
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <Link
                key={stat.label}
                href={stat.href}
                className="group flex min-h-[112px] min-w-0 flex-col justify-between rounded-[17px] border border-[#EEE7DE] bg-white p-3.5 transition-all duration-200 hover:border-[#D8C6B4] hover:shadow-[0_10px_28px_rgba(38,58,48,0.06)] active:scale-[0.99] sm:min-h-[132px] sm:rounded-[19px] sm:p-5"
              >
                <div className="flex min-w-0 items-start justify-between gap-2">
                  <span className="min-w-0 flex-1 text-[10px] font-medium leading-4 text-[#89847C] sm:text-[11px]">
                    {stat.label}
                  </span>

                  <span
                    className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${statColor(
                      stat.color
                    )}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                </div>

                <div className="mt-3 flex items-end justify-between gap-2">
                  <p className="min-w-0 break-words text-[25px] font-semibold tracking-tight text-[#263A30] sm:text-[30px]">
                    {stat.value}
                  </p>
                  <ArrowRight className="mb-1 h-4 w-4 shrink-0 text-[#B7AEA2] transition-all group-hover:translate-x-1 group-hover:text-[#B96748]" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Recent operations */}
      <section className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2 xl:gap-5">
        {/* Orders */}
        <div className="min-w-0 overflow-hidden rounded-[19px] border border-[#EEE7DE] bg-white sm:rounded-[21px]">
          <div className="flex items-center justify-between gap-3 border-b border-[#F0EBE4] px-4 py-4 sm:px-5">
            <div className="min-w-0">
              <h2 className="text-[14px] font-semibold text-[#263A30] sm:text-[15px]">
                Recent Orders
              </h2>
              <p className="mt-1 text-[10px] leading-4 text-[#89847C] sm:text-[11px]">
                Latest marketplace transactions
              </p>
            </div>

            <Link
              href="/admin/orders.ts"
              className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-[#A45D41] transition-colors hover:bg-[#F8F3ED] hover:text-[#263A30]"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-[#F0EBE4]">
            {(recentOrders ?? []).length === 0 && (
              <div className="px-5 py-9 text-center">
                <ShoppingBag className="mx-auto h-6 w-6 text-[#C7BCAF]" />
                <p className="mt-2 text-xs text-[#89847C]">
                  No orders recorded yet.
                </p>
              </div>
            )}

            {(recentOrders ?? []).map((order: any) => (
              <div
                key={order.id}
                className="flex min-w-0 flex-col gap-3 px-4 py-4 transition-colors hover:bg-[#FCFAF7] sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#F0F5F0] text-[#41694B]">
                    <ShoppingBag className="h-4 w-4" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-semibold text-[#263A30]">
                      Order #{order.order_number}
                    </p>
                    <p className="mt-1 truncate text-[10px] text-[#89847C]">
                      {order.vendors?.business_name ?? "Vendor"} ·{" "}
                      {String(order.status).replace(/_/g, " ")}
                    </p>
                  </div>
                </div>

                <Link
                  href={`/orders/${order.id}`}
                  className="inline-flex min-h-10 w-full shrink-0 items-center justify-center gap-1 rounded-xl border border-[#EEE7DE] px-3 text-[11px] font-semibold text-[#A45D41] transition-colors hover:bg-[#F8F3ED] hover:text-[#263A30] sm:min-h-9 sm:w-auto sm:border-0 sm:px-1"
                >
                  Open <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            ))}
          </div>
        </div>

        {/* Vendors */}
        <div className="min-w-0 overflow-hidden rounded-[19px] border border-[#EEE7DE] bg-white sm:rounded-[21px]">
          <div className="flex items-center justify-between gap-3 border-b border-[#F0EBE4] px-4 py-4 sm:px-5">
            <div className="min-w-0">
              <h2 className="text-[14px] font-semibold text-[#263A30] sm:text-[15px]">
                Recent Vendor Registrations
              </h2>
              <p className="mt-1 text-[10px] leading-4 text-[#89847C] sm:text-[11px]">
                Businesses recently added to the platform
              </p>
            </div>

            <Link
              href="/admin/registrations.ts"
              className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-[#A45D41] transition-colors hover:bg-[#F8F3ED] hover:text-[#263A30]"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-[#F0EBE4]">
            {(recentVendors ?? []).length === 0 && (
              <div className="px-5 py-9 text-center">
                <Store className="mx-auto h-6 w-6 text-[#C7BCAF]" />
                <p className="mt-2 text-xs text-[#89847C]">
                  {recentVendorError ? "Could not load vendor registrations." : "No vendor registrations yet."}
                </p>
              </div>
            )}

            {(recentVendors ?? []).map((vendor: any) => (
              <div
                key={vendor.id}
                className="flex min-w-0 flex-col gap-3 px-4 py-4 transition-colors hover:bg-[#FCFAF7] sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#F6F1EA] text-[#B96748]">
                    <Store className="h-4 w-4" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-semibold text-[#263A30]">
                      {vendor.business_name}
                    </p>
                    <p className="mt-1 truncate text-[10px] text-[#89847C]">
                      {vendor.city ?? "Location unavailable"} ·{" "}
                      {String(vendor.status).replace(/_/g, " ")}
                    </p>
                  </div>
                </div>

                <Link
                  href={
                    String(vendor.status || "").toLowerCase() === "draft"
                      ? "/admin/verifications?filter=draft"
                      : String(vendor.status || "").toLowerCase() === "verified"
                        ? "/admin/verifications?filter=verified"
                        : ["rejected", "suspended"].includes(String(vendor.status).toLowerCase())
                          ? `/admin/verifications?filter=${String(vendor.status).toLowerCase()}`
                          : "/admin/verifications?filter=pending"
                  }
                  className="inline-flex min-h-10 w-full shrink-0 items-center justify-center gap-1 rounded-xl border border-[#EEE7DE] px-3 text-[11px] font-semibold text-[#A45D41] transition-colors hover:bg-[#F8F3ED] hover:text-[#263A30] sm:min-h-9 sm:w-auto sm:border-0 sm:px-1"
                >
                  Review <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Activity */}
      <section className="min-w-0 overflow-hidden rounded-[19px] border border-[#EEE7DE] bg-white sm:rounded-[21px]">
        <div className="flex items-center justify-between gap-3 border-b border-[#F0EBE4] px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 shrink-0 text-[#B96748]" />
              <h2 className="text-[14px] font-semibold text-[#263A30] sm:text-[15px]">
                Recent Admin Activity
              </h2>
            </div>
            <p className="mt-1 text-[10px] leading-4 text-[#89847C] sm:text-[11px]">
              Latest recorded administrative actions
            </p>
          </div>

          <Link
            href="/admin/activity.ts"
            className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-[#A45D41] transition-colors hover:bg-[#F8F3ED] hover:text-[#263A30]"
          >
            Full log <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="divide-y divide-[#F0EBE4]">
          {(recentActivity ?? []).length === 0 && (
            <div className="px-5 py-9 text-center">
              <Activity className="mx-auto h-6 w-6 text-[#C7BCAF]" />
              <p className="mt-2 text-xs text-[#89847C]">
                No admin activity recorded yet.
              </p>
            </div>
          )}

          {(recentActivity ?? []).map((activity: any) => (
            <div
              key={activity.id}
              className="flex min-w-0 items-start gap-3 px-4 py-4 sm:px-5"
            >
              <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#F6F1EA] text-[#B96748]">
                <Activity className="h-4 w-4" />
              </span>

              <div className="min-w-0 flex-1">
                <p className="break-words text-xs font-semibold text-[#263A30]">
                  {activity.activity_type}
                </p>
                <p className="mt-1 break-words text-xs leading-5 text-[#77746E]">
                  {activity.description}
                </p>
                <p className="mt-1.5 text-[10px] text-[#A69D91]">
                  {new Date(activity.created_at).toLocaleString("en-BD")}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="flex items-center justify-center gap-2 pb-2 pt-1 text-center text-[10px] text-[#A69D91] sm:text-[11px]">
        <UserRound className="h-3.5 w-3.5 shrink-0" />
        Administrative overview · CaterHub BD
      </div>
    </main>
  );
}
