import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { setVendorStatusAction } from "@/lib/actions/admin";
import { confirmManualPaymentAction } from "@/lib/actions/order";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getBusinessTypeLabel } from "@/lib/vendor-categories";
import { formatBDT } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/dashboard");

  const [{ data: vendors }, { data: pendingPayments }] = await Promise.all([
    supabase.from("vendors").select("*").order("created_at", { ascending: false }),
    supabase
      .from("payments")
      .select("id, method, amount, provider_ref, initiated_at, orders(order_number)")
      .eq("status", "initiated")
      .order("initiated_at", { ascending: false }),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-2xl font-semibold text-forest-deep">Admin Dashboard</h1>
      <p className="mt-1 text-muted">Review vendor applications, verification states, and manual payments.</p>

      {pendingPayments && pendingPayments.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold text-forest-deep">Pending Manual Payments</h2>
          <div className="mt-3 space-y-3">
            {pendingPayments.map((p) => {
              const order = p.orders as { order_number?: string } | null;
              return (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card">
                  <div>
                    <p className="font-medium">{order?.order_number ?? "Order"} â€” {String(p.method).toUpperCase()} ({p.provider_ref ?? "No ref"})</p>
                    <p className="text-xs text-muted">Amount: {formatBDT(Number(p.amount))}</p>
                  </div>
                  <form action={confirmManualPaymentAction}>
                    <input type="hidden" name="payment_id" value={p.id} />
                    <Button size="sm" type="submit">Confirm Payment</Button>
                  </form>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-forest-deep">Vendor Verification Queue</h2>
        <div className="mt-4 space-y-4">
          {(vendors ?? []).map((v) => {
            const details = (v.category_details as Record<string, string>) ?? {};
            return (
              <div key={v.id} className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-forest-deep">{v.business_name}</p>
                      <Badge variant={v.status === "verified" ? "success" : v.status === "action_required" ? "warning" : "outline"}>
                        {String(v.status).replace(/_/g, " ")}
                      </Badge>
                      <Badge variant="outline">{getBusinessTypeLabel(v.business_type)}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted">{v.city}, {v.district} â€¢ {v.tagline ?? "No tagline"}</p>
                    <p className="mt-1 text-xs text-muted">
                      Services: {(v.service_categories ?? []).join(", ") || "Not specified"}
                    </p>
                    {Object.keys(details).length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted">
                        {Object.entries(details).slice(0, 4).map(([k, val]) => (
                          <span key={k} className="rounded-lg bg-cream px-2 py-1">{k.replace(/_/g, " ")}: {val}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <form action={setVendorStatusAction} className="mt-4 flex flex-col gap-2 border-t border-charcoal/10 pt-3 md:flex-row md:items-center">
                  <input type="hidden" name="vendor_id" value={v.id} />
                  <input
                    name="approval_notes"
                    defaultValue={v.approval_notes ?? ""}
                    placeholder="Admin note (shown when requesting info or rejecting)"
                    className="h-10 flex-1 rounded-xl border border-charcoal/15 px-3 text-sm"
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" type="submit" name="status" value="verified">Approve</Button>
                    <Button size="sm" variant="secondary" type="submit" name="status" value="action_required">Request Info</Button>
                    <Button size="sm" variant="secondary" type="submit" name="status" value="rejected">Reject</Button>
                    <Button size="sm" variant="ghost" type="submit" name="status" value="suspended">Suspend</Button>
                  </div>
                </form>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
