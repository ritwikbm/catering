import { BackLink } from "@/components/app/back-link";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { MessageSquare, ExternalLink, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";
import { customerStatusLabel } from "@/lib/status-labels";

export const dynamic = "force-dynamic";

export default async function AdminQuotationDetailPage({ params }: { params: any }) {
  const resolved = await Promise.resolve(params);
  const id = String(resolved?.id || "");

  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/dashboard");

  const { data: reqRaw } = await supabase.from("quotation_requests").select("*").eq("id", id).maybeSingle();
  const req = reqRaw as any;
  if (!req) notFound();

  const [{ data: recRaw }, { data: qRaw }] = await Promise.all([
    supabase.from("quotation_recipients").select("*, vendors(id, business_name, slug, status)").eq("quotation_request_id", id),
    supabase.from("quotations").select("*, vendors(id, business_name, slug)").eq("quotation_request_id", id).order("created_at", { ascending: false }),
  ]);

  const recipients: any[] = (recRaw ?? []) as any[];
  const quotations: any[] = (qRaw ?? []) as any[];

  const total = (q: any) => Number(q?.total_amount ?? q?.grand_total ?? q?.amount ?? 0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <BackLink href="/admin/quotations.ts" label="Back to All Quotations" className="text-emerald-700" />

      <h1 className="mt-1 text-2xl font-semibold text-forest-deep">{req.title || "Catering Request"}</h1>
      <p className="mt-1 text-sm text-muted">
        {req.event_type} • {req.event_date} {req.event_time || ""} • {req.guest_count} guests
      </p>
      <p className="mt-1 text-xs text-muted">Location: {req.event_location}</p>
      <div className="mt-2 flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-forest-soft px-2 py-0.5 font-medium text-forest">
          {String(req.ordering_method || "public_bidding").replace(/_/g, " ")}
        </span>
        <span className="rounded-full bg-cream px-2 py-0.5 font-medium">
          {req.is_public ? "Public" : "Targeted"}
        </span>
        <span className="rounded-full bg-cream px-2 py-0.5 font-medium capitalize">
          {customerStatusLabel(req.status)}
        </span>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="min-w-0 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-5">
          <p className="text-xs font-medium text-muted">Requirements</p>
          <p className="mt-1 whitespace-pre-line text-sm">
            {req.additional_instructions || "No additional requirements."}
          </p>
          {Array.isArray(req.cuisine_preferences) && req.cuisine_preferences.length > 0 && (
            <p className="mt-2 text-xs text-muted">
              Cuisines: {req.cuisine_preferences.join(", ")}
            </p>
          )}
          {req.dietary_requirements && (
            <p className="mt-1 text-xs text-muted">Dietary: {req.dietary_requirements}</p>
          )}
        </div>
        <div className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
          <p className="text-xs font-medium text-muted">Budget</p>
          <p className="mt-1 text-sm">
            {req.budget_min ? formatBDT(Number(req.budget_min)) : "—"} – {req.budget_max ? formatBDT(Number(req.budget_max)) : "—"}
          </p>
          <p className="mt-3 text-xs font-medium text-muted">Customer ID</p>
          <p className="mt-0.5 text-sm">{String(req.customer_id || "").slice(0, 8)}…</p>
        </div>
      </div>

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-forest-deep">
            Submitted Quotations ({quotations.length})
          </h2>
          <Link href="/admin/quotations.ts" className="text-xs text-emerald-700 underline">All</Link>
        </div>
        {quotations.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-charcoal/10 bg-white p-4 text-sm text-muted shadow-card sm:p-6">
            No quotations submitted yet.
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            {quotations.map((q) => {
              const st = String(q.status || "sent").toLowerCase();
              return (
                <div key={q.id} className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-forest-deep">
                        {q.vendors?.business_name || "Caterer"}
                      </p>
                      {q.vendors?.slug && (
                        <Link href={`/caterers/${q.vendors.slug}`} target="_blank"
                          className="mt-0.5 inline-flex items-center gap-1 text-xs text-emerald-700 underline">
                          Public profile <ExternalLink className="h-3 w-3" />
                        </Link>
                      )}
                      <p className="mt-2 text-lg font-semibold text-forest">{formatBDT(total(q))}</p>
                      {q.notes && <p className="mt-1 text-xs text-muted">{q.notes}</p>}
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                      st === "accepted" ? "bg-emerald-100 text-emerald-800"
                      : st === "rejected" ? "bg-red-100 text-red-700"
                      : "bg-amber-100 text-amber-800"
                    }`}>
                      {st.replace(/_/g, " ")}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="mt-8">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-forest-deep">
          <Users className="h-4 w-4" /> Invited Vendors ({recipients.length})
        </h2>
        {recipients.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-charcoal/10 bg-white p-6 text-sm text-muted shadow-card">
            No specific vendors were invited.
          </div>
        ) : (
          <div className="mt-3 space-y-2">
            {recipients.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-charcoal/10 bg-white p-3 text-sm shadow-card">
                <div>
                  <p className="font-medium text-forest-deep">{r.vendors?.business_name || "Vendor"}</p>
                  <p className="text-xs text-muted">Status: {String(r.status || "").replace(/_/g, " ")}</p>
                </div>
                {r.vendors?.slug && (
                  <Link href={`/caterers/${r.vendors.slug}`} target="_blank"
                    className="text-xs text-emerald-700 underline">View</Link>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}