import { BackLink } from "@/components/app/back-link";
import { notFound, redirect } from "next/navigation";
import { Star } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { submitReviewAction } from "@/lib/actions/review";

export const dynamic = "force-dynamic";

export default async function ReviewPage({ params }: { params: any }) {
  const resolved = await Promise.resolve(params);
  const id = String(resolved?.id || "");

  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: orderRaw } = await supabase.from("orders")
    .select("id, customer_id, vendor_id, status, order_number, vendors(business_name)")
    .eq("id", id).maybeSingle();
  const order = orderRaw as any;
  if (!order || order.customer_id !== user.id) notFound();

  const eligible = ["delivered", "completed"].includes(String(order.status));
  const { data: existingRaw } = await supabase.from("reviews").select("*").eq("order_id", id).maybeSingle();
  const existing = existingRaw as any;

  return (
    <div className="mx-auto w-full max-w-xl px-3 py-5 sm:px-4 sm:py-8">
      <BackLink href={`/orders/${id}`} label="Back to Order" className="text-emerald-700" />
      <h1 className="mt-1 text-2xl font-semibold text-forest-deep">Rate Your Experience</h1>
      <p className="mt-1 text-sm text-muted">{order.vendors?.business_name || "Vendor"} • Order #{order.order_number}</p>

      {!eligible ? (
        <div className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          You can rate this order after it is delivered or completed. Current status: {String(order.status || "").replace(/_/g, " ")}.
        </div>
      ) : (
        <form action={submitReviewAction} className="mt-5 space-y-4 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-5">
          <input type="hidden" name="order_id" value={id} />
          <div>
            <label className="text-sm font-medium">Rating *</label>
            <select name="rating" defaultValue={existing?.rating || "5"} required className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm">
              <option value="5">5 — Excellent</option>
              <option value="4">4 — Very good</option>
              <option value="3">3 — Good</option>
              <option value="2">2 — Fair</option>
              <option value="1">1 — Poor</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium">Review</label>
            <textarea name="comment" rows={4} defaultValue={existing?.comment || ""} placeholder="Share your experience..." className="mt-1 w-full rounded-xl border border-charcoal/15 p-3 text-sm" />
          </div>
          <button type="submit" className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-medium text-white sm:w-auto">
            <Star className="h-4 w-4" /> {existing ? "Update Review" : "Submit Review"}
          </button>
        </form>
      )}
    </div>
  );
}