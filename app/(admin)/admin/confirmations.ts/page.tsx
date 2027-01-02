import { BackLink } from "@/components/app/back-link";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminConfirmationsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/dashboard");

  const { data: orders } = await supabase
    .from("orders")
    .select("*, vendors(business_name)")
    .in("status", ["awaiting_confirmation", "confirmed", "cancelled"])
    .order("created_at", { ascending: false })
    .limit(100);

  const list = orders ?? [];
  const awaiting = list.filter((o: any) => o.status === "awaiting_confirmation");
  const confirmed = list.filter((o: any) => o.status === "confirmed");
  const cancelled = list.filter((o: any) => o.status === "cancelled");

  return (
    <div className="mx-auto w-full max-w-6xl px-3 py-6 sm:px-4 sm:py-8">
      <BackLink href="/admin" label="Back to Admin" className="text-emerald-700" />
      <h1 className="mt-1 text-2xl font-semibold text-forest-deep">Order Confirmation Monitoring</h1>
      <div className="mt-4 grid grid-cols-1 gap-3 text-center text-sm sm:grid-cols-3">
        <div className="rounded-2xl border border-charcoal/10 bg-white p-4">
          <p className="text-xs text-muted">Awaiting Confirmation</p>
          <p className="text-xl font-bold text-forest-deep sm:text-2xl">{awaiting.length}</p>
        </div>
        <div className="rounded-2xl border border-charcoal/10 bg-white p-4">
          <p className="text-xs text-muted">Confirmed</p>
          <p className="text-2xl font-bold text-forest-deep">{confirmed.length}</p>
        </div>
        <div className="rounded-2xl border border-charcoal/10 bg-white p-4">
          <p className="text-xs text-muted">Cancelled</p>
          <p className="text-2xl font-bold text-forest-deep">{cancelled.length}</p>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {list.map((o: any) => (
          <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card text-sm">
            <div>
              <p className="font-medium text-forest-deep">#{o.order_number} — {o.vendors?.business_name ?? "Vendor"}</p>
              <p className="text-xs text-muted">
                Event: {o.event_date ?? "—"} • Total: {formatBDT(Number(o.grand_total || 0))} • Status: {String(o.status).replace(/_/g, " ")}
              </p>
            </div>
            <Link href={`/orders/${o.id}`} className="text-xs text-emerald-700 underline">Open</Link>
          </div>
        ))}
        {list.length === 0 && <p className="text-sm text-muted">No confirmation records yet.</p>}
      </div>
    </div>
  );
}