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
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const supabase = createClient();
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
    { count: ordersCount },
    { count: pendingOrders },
    { count: completedOrders },
    { count: requestsCount },
    { count: eventsCount },
    { count: disputesCount },
    { data: recentOrders },
    { data: recentVendors },
    { data: recentActivity },
  ] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("vendors").select("id", { count: "exact", head: true }),
    supabase
      .from("vendors")
      .select("id", { count: "exact", head: true })
      .in("status", ["submitted", "pending", "under_review"]),
    supabase.from("orders").select("id", { count: "exact", head: true }),
    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("status", "awaiting_confirmation"),
    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .in("status", ["completed", "delivered"]),
    supabase.from("quotation_requests").select("id", { count: "exact", head: true }),
    supabase.from("events").select("id", { count: "exact", head: true }),
    supabase
      .from("disputes")
      .select("id", { count: "exact", head: true })
      .neq("status", "closed"),
    supabase
      .from("orders")
      .select("id, order_number, status, grand_total, created_at, vendors(business_name)")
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
    { label: "Users", value: customersCount ?? 0, href: "/admin/users", icon: Users },
    { label: "Vendors", value: vendorsCount ?? 0, href: "/admin/vendors", icon: Store },
    { label: "Pending Vendors", value: pendingVendors ?? 0, href: "/admin/verifications", icon: ShieldCheck },
    { label: "Orders", value: ordersCount ?? 0, href: "/admin/orders", icon: FileText },
    { label: "Awaiting Confirm", value: pendingOrders ?? 0, href: "/admin/confirmations", icon: ClipboardList },
    { label: "Completed Orders", value: completedOrders ?? 0, href: "/admin/orders", icon: CheckCircle2 },
    { label: "Requests", value: requestsCount ?? 0, href: "/admin/quotations", icon: Activity },
    { label: "Events", value: eventsCount ?? 0, href: "/admin/events", icon: CalendarDays },
    { label: "Open Disputes", value: disputesCount ?? 0, href: "/admin/disputes", icon: AlertTriangle },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-semibold text-forest-deep">Admin Control Center</h1>
      <p className="mt-1 text-sm text-muted">
        Complete operational visibility over CaterHub BD — all numbers come from live database records.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Link
              key={s.label}
              href={s.href}
              className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card hover:border-forest/40 transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted">{s.label}</span>
                <Icon className="h-4 w-4 text-forest" />
              </div>
              <p className="mt-2 text-2xl font-bold text-forest-deep">{s.value}</p>
            </Link>
          );
        })}
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-forest-deep">Recent Orders</h2>
            <Link href="/admin/orders" className="text-xs text-emerald-700 underline">
              View all
            </Link>
          </div>
          <ul className="mt-3 divide-y divide-charcoal/10 text-sm">
            {(recentOrders ?? []).length === 0 && (
              <li className="py-3 text-xs text-muted">No orders yet.</li>
            )}
            {(recentOrders ?? []).map((o: any) => (
              <li key={o.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-medium">#{o.order_number}</p>
                  <p className="text-xs text-muted">
                    {o.vendors?.business_name ?? "Vendor"} •{" "}
                    {String(o.status).replace(/_/g, " ")}
                  </p>
                </div>
                <Link href={`/orders/${o.id}`} className="text-xs text-emerald-700 underline">
                  Open
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-forest-deep">Recent Vendor Registrations</h2>
            <Link href="/admin/vendors" className="text-xs text-emerald-700 underline">
              View all
            </Link>
          </div>
          <ul className="mt-3 divide-y divide-charcoal/10 text-sm">
            {(recentVendors ?? []).length === 0 && (
              <li className="py-3 text-xs text-muted">No vendors yet.</li>
            )}
            {(recentVendors ?? []).map((v: any) => (
              <li key={v.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-medium">{v.business_name}</p>
                  <p className="text-xs text-muted">
                    {v.city ?? "—"} • {String(v.status).replace(/_/g, " ")}
                  </p>
                </div>
                <Link href="/admin/verifications" className="text-xs text-emerald-700 underline">
                  Review
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-8 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-forest-deep">Recent Admin Activity</h2>
          <Link href="/admin/activity" className="text-xs text-emerald-700 underline">
            Full log
          </Link>
        </div>
        <ul className="mt-3 divide-y divide-charcoal/10 text-xs">
          {(recentActivity ?? []).length === 0 && (
            <li className="py-3 text-muted">No admin activity recorded yet.</li>
          )}
          {(recentActivity ?? []).map((a: any) => (
            <li key={a.id} className="py-2.5">
              <span className="font-medium">{a.activity_type}</span> — {a.description}
              <span className="ml-2 text-muted">
                {new Date(a.created_at).toLocaleString("en-BD")}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}