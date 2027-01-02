import { BackLink } from "@/components/app/back-link";
import { notFound, redirect } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { fileDisputeAction } from "@/lib/actions/dispute";

export const dynamic = "force-dynamic";

export default async function DisputePage({ params }: { params: any }) {
  const resolved = await Promise.resolve(params);
  const id = String(resolved?.id || "");

  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: orderRaw } = await supabase.from("orders")
    .select("id, customer_id, vendor_id, order_number, vendors(business_name)")
    .eq("id", id).maybeSingle();
  const order = orderRaw as any;
  if (!order || order.customer_id !== user.id) notFound();

  return (
    <div className="mx-auto w-full max-w-xl px-3 py-5 sm:px-4 sm:py-8">
      <BackLink href={`/orders/${id}`} label="Back to Order" className="text-emerald-700" />
      <h1 className="mt-1 text-2xl font-semibold text-forest-deep">Report a Problem</h1>
      <p className="mt-1 text-sm text-muted">{order.vendors?.business_name || "Vendor"} • Order #{order.order_number}</p>

      <form action={fileDisputeAction} className="mt-5 space-y-4 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-5">
        <input type="hidden" name="order_id" value={id} />
        <div>
          <label className="text-sm font-medium">What went wrong? *</label>
          <select name="category" required className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm">
            <option value="food_quality">Food quality</option>
            <option value="delivery_delay">Delivery delay</option>
            <option value="quantity">Incorrect quantity</option>
            <option value="pricing">Pricing</option>
            <option value="cancellation">Cancellation issue</option>
            <option value="payment">Payment issue</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div>
          <label className="text-sm font-medium">Describe the issue *</label>
          <textarea name="description" rows={5} required placeholder="What happened?" className="mt-1 w-full rounded-xl border border-charcoal/15 p-3 text-sm" />
        </div>
        <button type="submit" className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-terracotta px-5 py-3 text-sm font-medium text-white sm:w-auto">
          <AlertTriangle className="h-4 w-4" /> Submit Report
        </button>
      </form>
    </div>
  );
}