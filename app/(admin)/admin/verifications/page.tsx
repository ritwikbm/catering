import { verificationDocuments } from "@/lib/verification-documents";
import { BackLink } from "@/components/app/back-link";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateVendorVerificationAction } from "@/lib/actions/admin-verification";

export const dynamic = "force-dynamic";

export default async function AdminVerificationsPage({ searchParams }: { searchParams?: any }) {
  const sp = (await Promise.resolve(searchParams)) || {};
  const filter = String(sp?.filter || "pending");

  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/dashboard");

  const [result, documents] = await Promise.all([
    supabase.rpc("admin_list_vendors", { p_limit: 500 }),
    verificationDocuments(supabase),
  ]);
  if (result.error || !Array.isArray(result.data)) {
    return <p role="alert" className="p-6">Could not load vendor applications. Please retry.</p>;
  }
  const allVendors: any[] = result.data;
  const documentError = documents === null;
  const docsList = documents ?? [];

  const pending = allVendors.filter((v) => ["submitted", "pending", "pending_verification", "under_review", "action_required"].includes(String(v.status || "").toLowerCase()));
  const verified = allVendors.filter((v) => String(v.status || "").toLowerCase() === "verified");
  const drafts = allVendors.filter((v) => String(v.status || "").toLowerCase() === "draft");
  const rejected = allVendors.filter((v) => String(v.status || "").toLowerCase() === "rejected");
  const suspended = allVendors.filter((v) => String(v.status || "").toLowerCase() === "suspended");

  const tabs = [
    { key: "pending", label: "Pending", count: pending.length },
    { key: "draft", label: "Incomplete", count: drafts.length },
    { key: "verified", label: "Approved", count: verified.length },
    { key: "rejected", label: "Rejected", count: rejected.length },
    { key: "suspended", label: "Suspended", count: suspended.length },
    { key: "all", label: "All", count: allVendors.length },
  ];

  const vendors = filter === "pending" ? pending
    : filter === "draft" ? drafts
    : filter === "verified" ? verified
    : filter === "rejected" ? rejected
    : filter === "suspended" ? suspended
    : allVendors;

  return (
    <div className="mx-auto w-full max-w-5xl px-3 py-6 sm:px-4 sm:py-8">
      <BackLink href="/admin" label="Back to Admin" className="text-emerald-700" />
      <h1 className="mt-1 text-2xl font-semibold text-forest-deep">Vendor Verification Center</h1>
      <p className="mt-1 text-sm text-muted">Review submitted applications and manage incomplete vendor registrations from one place.</p>

      <div className="mt-5 flex gap-1 overflow-x-auto border-b border-charcoal/10 pb-px">
        {tabs.map((t) => (
          <Link key={t.key} href={`/admin/verifications?filter=${t.key}`}
            className={`-mb-px min-h-11 shrink-0 border-b-2 px-3 py-2 text-sm font-medium ${
              filter === t.key ? "border-forest text-forest" : "border-transparent text-muted hover:text-forest"
            }`}>
            {t.label} <span className="ml-1 rounded-full bg-cream px-1.5 text-[10px]">{t.count}</span>
          </Link>
        ))}
      </div>

      {documentError && <p role="alert" className="mt-4">Could not load verification documents. Retry before reviewing applications.</p>}
      {vendors.length === 0 ? (
        <p className="mt-8 text-sm text-muted">No vendors in this category.</p>
      ) : (
        <div className="mt-6 space-y-5">
          {vendors.map((v) => {
            const vDocs = docsList.filter((d) => String(d.vendor_id) === String(v.id));
            return (
              <div key={v.id} className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-forest-deep">{v.business_name}</h2>
                    <p className="text-xs text-muted">Type: {v.business_type || "—"} • {v.city || ""}{v.district ? `, ${v.district}` : ""}</p>
                    <p className="mt-2 max-w-2xl text-sm text-muted">{v.description || v.tagline || "No description."}</p>
                    <p className="mt-2 text-xs text-muted">
                      Phone: {v.phone || "—"} • Email: {v.email || "—"}
                      {v.years_experience ? ` • ${v.years_experience}+ yrs` : ""}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className="rounded-full bg-forest-soft px-3 py-1 text-xs font-medium capitalize text-forest">
                      {String(v.status || "unknown").replace(/_/g, " ")}
                    </span>
                    {v.slug && (
                      <Link href={`/caterers/${v.slug}`} target="_blank" className="text-xs text-emerald-700 underline">
                        View Public Profile
                      </Link>
                    )}
                  </div>
                </div>

                {String(v.status || "").toLowerCase() === "draft" && (
                  <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    This vendor account has been created but the owner has not submitted the verification application yet. You can request completion, or take an administrative decision below.
                  </p>
                )}

                <div className="mt-4 border-t border-charcoal/10 pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Submitted Documents ({documentError ? "unavailable" : vDocs.length})
                  </p>
                  {documentError ? null : vDocs.length === 0 ? (
                    <p className="mt-1 text-xs text-muted">No documents uploaded.</p>
                  ) : (
                    <ul className="mt-2 space-y-1 text-xs">
                      {vDocs.map((doc) => {
                        const url = doc.signed_url || "";
                        return (
                          <li key={doc.id} className="flex items-center justify-between gap-2 rounded-lg border border-charcoal/10 px-3 py-2">
                            <span>
                              {doc.doc_type || doc.document_type || "Document"}{" "}
                              {doc.status ? `(${doc.status})` : ""}
                            </span>
                            {url ? (
                              <a href={url} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">
                                Open
                              </a>
                            ) : (
                              <span className="text-muted">No link</span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                <form action={updateVendorVerificationAction} className="mt-5 space-y-3 border-t border-charcoal/10 pt-4">
                  <input type="hidden" name="vendor_id" value={v.id} />
                  <div>
                    <label className="text-xs font-medium text-muted">Note shared with vendor</label>
                    <textarea name="note" rows={2} defaultValue={v.approval_notes ?? ""}
                      placeholder="e.g. Trade license unclear, please re-upload..."
                      className="mt-1 w-full rounded-xl border border-charcoal/15 p-2 text-sm" />
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
                    <button type="submit" name="action" value="approve" disabled={documentError || vDocs.some(d => !d.signed_url)} className="disabled:opacity-50 min-h-11 w-full rounded-xl bg-emerald-700 px-4 py-3 text-xs font-semibold text-white hover:bg-emerald-800 sm:w-auto">
                      Approve
                    </button>
                    <button type="submit" name="action" value="request_action" className="min-h-11 w-full rounded-xl border border-charcoal/20 bg-white px-4 py-3 text-xs font-semibold hover:bg-gray-50 sm:w-auto">
                      {String(v.status || "").toLowerCase() === "draft" ? "Request Completion" : "Request Action"}
                    </button>
                    <button type="submit" name="action" value="reject" className="min-h-11 w-full rounded-xl bg-terracotta px-4 py-3 text-xs font-semibold text-white hover:opacity-90 sm:w-auto">
                      Reject
                    </button>
                    <button type="submit" name="action" value="suspend" className="min-h-11 w-full rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 hover:bg-red-100 sm:w-auto">
                      Suspend
                    </button>
                  </div>
                </form>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}