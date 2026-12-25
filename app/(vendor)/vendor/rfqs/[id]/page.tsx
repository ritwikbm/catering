import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { QuotationBuilder } from "@/components/quotation/quotation-builder";

export const dynamic = "force-dynamic";

export default async function VendorRfqDetailPage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: member } = await supabase.from("vendor_members").select("vendor_id").eq("user_id", user.id).eq("is_active", true).maybeSingle();
  const vendorId = member?.vendor_id as string | undefined;
  if (!vendorId) redirect("/vendor/dashboard");

  const { data: req } = await supabase.from("quotation_requests").select("*").eq("id", params.id).maybeSingle();
  if (!req) notFound();

  const { data: existingQuote } = await supabase
    .from("quotations")
    .select("id, total_amount, status, valid_until, current_version_id")
    .eq("quotation_request_id", req.id)
    .eq("vendor_id", vendorId)
    .maybeSingle();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <Link href="/vendor/dashboard" className="text-sm text-forest hover:underline">â† Back to dashboard</Link>
      <h1 className="mt-4 text-2xl font-semibold text-forest-deep">Quotation Request Details</h1>

      <div className="mt-4 rounded-2xl border border-charcoal/10 bg-white p-6 shadow-card">
        <div className="grid gap-3 text-sm md:grid-cols-2">
          <p><span className="text-muted">Event:</span> {req.event_type}</p>
          <p><span className="text-muted">Date:</span> {req.event_date} {req.event_time ?? ""}</p>
          <p><span className="text-muted">Guests:</span> {req.guest_count}</p>
          <p><span className="text-muted">Location:</span> {req.event_location}</p>
          {req.service_type && <p><span className="text-muted">Service:</span> {req.service_type}</p>}
          {(req.budget_min || req.budget_max) && <p><span className="text-muted">Budget:</span> à§³{req.budget_min ?? 0} â€“ à§³{req.budget_max ?? "Any"}</p>}
        </div>
        {req.cuisine_preferences && req.cuisine_preferences.length > 0 && <p className="mt-3 text-sm"><span className="text-muted">Cuisines:</span> {req.cuisine_preferences.join(", ")}</p>}
        {req.dietary_requirements && <p className="mt-2 text-sm"><span className="text-muted">Dietary:</span> {req.dietary_requirements}</p>}
        {req.additional_instructions && <p className="mt-2 text-sm"><span className="text-muted">Instructions:</span> {req.additional_instructions}</p>}
      </div>

      <h2 className="mt-8 text-xl font-semibold text-forest-deep">{existingQuote ? "Update Your Quotation" : "Build & Send Quotation"}</h2>
      {existingQuote && <p className="mt-1 text-sm text-muted">Current status: <span className="capitalize font-medium">{existingQuote.status}</span> â€” saving again creates a new revision.</p>}

      <QuotationBuilder
        quotationRequestId={req.id}
        vendorId={vendorId}
        defaultTotal={existingQuote?.total_amount ? Number(existingQuote.total_amount) : undefined}
        defaultValidity={existingQuote?.valid_until ?? undefined}
      />
    </div>
  );
}
