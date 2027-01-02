import { BackLink } from "@/components/app/back-link";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Star, AlertTriangle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { deleteReviewAction } from "@/lib/actions/admin-reviews";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/dashboard");

  const [{ data: reviewsRaw }, { count: disputeCount }] = await Promise.all([
    supabase.from("reviews").select("id, vendor_id, rating, comment, created_at, vendors(business_name)").order("created_at", { ascending: false }).limit(200),
    supabase.from("disputes").select("id", { count: "exact", head: true }).neq("status", "closed"),
  ]);

  const reviews: any[] = (reviewsRaw ?? []) as any[];
  const avg = reviews.length
    ? (reviews.reduce((s, r) => s + Number(r.rating || 0), 0) / reviews.length).toFixed(1)
    : "—";

  return (
    <div className="mx-auto w-full max-w-5xl px-3 py-5 sm:px-4 sm:py-8">
      <BackLink href="/admin" label="Back to Admin" className="text-emerald-700" />
      <h1 className="mt-1 text-2xl font-semibold text-forest-deep">Reviews & Reports</h1>
      <p className="mt-1 text-sm text-muted">Monitor customer reviews and remove abusive or fake ones.</p>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
        <div className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card">
          <p className="text-xs text-muted">Total Reviews</p>
          <p className="mt-1 text-2xl font-bold text-forest-deep">{reviews.length}</p>
        </div>
        <div className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card">
          <p className="text-xs text-muted">Average Rating</p>
          <p className="mt-1 inline-flex items-center gap-1 text-2xl font-bold text-forest-deep">
            <Star className="h-5 w-5 fill-amber-500 text-amber-500" /> {avg}
          </p>
        </div>
        <Link href="/admin/disputes.ts" className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card hover:border-forest/40">
          <p className="text-xs text-muted">Open Disputes / Reports</p>
          <p className="mt-1 inline-flex items-center gap-1 text-2xl font-bold text-forest-deep">
            <AlertTriangle className="h-5 w-5 text-terracotta" /> {disputeCount ?? 0}
          </p>
        </Link>
      </div>

      {reviews.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-charcoal/10 bg-white p-4 text-sm text-muted shadow-card sm:p-6">
          No customer reviews yet.
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {reviews.map((r) => (
            <div key={r.id} className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-forest-deep">{r.vendors?.business_name || "Vendor"}</p>
                  <p className="mt-1 inline-flex items-center gap-1 text-sm text-amber-600">
                    <Star className="h-4 w-4 fill-amber-500 text-amber-500" /> {Number(r.rating || 0).toFixed(1)} / 5
                  </p>
                  {(r.comment || r.review || r.body) && (
                    <p className="mt-2 max-w-2xl text-sm text-charcoal">{r.comment || r.review || r.body}</p>
                  )}
                  <p className="mt-2 text-xs text-muted">{r.created_at ? new Date(r.created_at).toLocaleString("en-BD") : ""}</p>
                </div>
                <form action={deleteReviewAction}>
                  <input type="hidden" name="review_id" value={r.id} />
                  <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100">
                    Delete Review
                  </button>
                </form>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}