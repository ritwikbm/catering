
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ShieldCheck,
  Upload,
  FileText,
  Store,
  Eye,
  UtensilsCrossed,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  saveVendorOnboardingAction,
  submitVendorVerificationAction,
  uploadVendorDocumentAction,
} from "@/lib/actions/vendor-onboarding";

export const dynamic = "force-dynamic";

const BUSINESS_TYPES = [
  { value: "individual_caterer", label: "Individual Caterer" },
  { value: "catering_company", label: "Catering Company" },
  { value: "restaurant", label: "Restaurant" },
  { value: "home_based", label: "Home-Based Food Business" },
  { value: "hotel_banquet", label: "Hotel / Banquet" },
  { value: "event_management", label: "Event Management Company" },
];

const STATUS_LABEL: Record<string, string> = {
  draft: "Draft — not submitted",
  submitted: "Submitted — waiting for admin review",
  pending: "Pending review",
  under_review: "Under review",
  action_required: "Action required from you",
  approved: "Approved",
  verified: "Verified",
  rejected: "Rejected",
  suspended: "Suspended",
};

export default async function VendorOnboardingPage({
  searchParams,
}: {
  searchParams?: any;
}) {
  const sp = (await Promise.resolve(searchParams)) || {};
  const supabase: any = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  let { data: vmRaw } = await supabase
    .from("vendor_members")
    .select("vendor_id, vendors(*)")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (!vmRaw?.vendor_id) {
    try {
      const { data: newId } = await supabase.rpc("ensure_my_vendor");

      if (newId) {
        const refetch = await supabase
          .from("vendor_members")
          .select("vendor_id, vendors(*)")
          .eq("user_id", user.id)
          .eq("is_active", true)
          .maybeSingle();

        vmRaw = refetch.data;
      }
    } catch {}
  }

  const vm = vmRaw as any;
  const vendor = vm?.vendors;

  if (!vendor) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <h1 className="text-2xl font-semibold text-forest-deep">
          Vendor Onboarding
        </h1>
        <p className="mt-2 text-sm text-muted">
          No vendor business found for your account.
        </p>
        <Link
          href="/vendor/register"
          className="mt-4 inline-block rounded-xl bg-forest px-4 py-2 text-sm font-medium text-white"
        >
          Register as Vendor
        </Link>
      </div>
    );
  }

  const { data: docsRaw } = await supabase
    .from("vendor_documents")
    .select("*")
    .eq("vendor_id", vendor.id)
    .order("created_at", { ascending: false });

  const docs: any[] = await Promise.all(
    ((docsRaw ?? []) as any[]).map(async (d) => {
      const raw = d.file_url || d.document_url || d.url || d.path || "";
      let url = raw;

      if (raw && !raw.startsWith("http")) {
        try {
          const { data } = await supabase.storage
            .from("vendor-documents")
            .createSignedUrl(raw, 3600);

          if (data?.signedUrl) url = data.signedUrl;
        } catch {}
      }

      return { ...d, display_url: url };
    })
  );

  const statusKey = String(vendor.status || "draft").toLowerCase();
  const statusText = STATUS_LABEL[statusKey] || statusKey.replace(/_/g, " ");
  const isVerified = ["verified", "approved"].includes(statusKey);
  const isSubmitted = ["submitted", "pending", "under_review"].includes(
    statusKey
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-forest-deep">
            Vendor Onboarding & Verification
          </h1>
          <p className="mt-1 text-sm text-muted">{vendor.business_name}</p>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-medium ${
            isVerified
              ? "bg-emerald-100 text-emerald-800"
              : statusKey === "rejected" || statusKey === "suspended"
                ? "bg-red-100 text-red-700"
                : "bg-amber-100 text-amber-800"
          }`}
        >
          {statusText}
        </span>
      </div>

      {sp.saved && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Business details saved.
        </div>
      )}

      {sp.submitted && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Submitted for verification. Admin will review soon.
        </div>
      )}

      {sp.doc_uploaded && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Document uploaded.
        </div>
      )}

      {sp.error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {decodeURIComponent(String(sp.error))}
        </div>
      )}

      {sp.already_verified && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Your business is already verified.
        </div>
      )}

      {vendor.admin_notes && (
        <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <strong>Admin note:</strong> {vendor.admin_notes}
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        <Link
          href="/vendor/profile-builder"
          className="inline-flex items-center gap-1.5 rounded-xl border border-charcoal/15 bg-white px-3 py-2 text-xs font-medium hover:bg-gray-50"
        >
          <Store className="h-4 w-4" /> Logo / Cover / Gallery
        </Link>
        <Link
          href="/vendor/preview"
          className="inline-flex items-center gap-1.5 rounded-xl border border-charcoal/15 bg-white px-3 py-2 text-xs font-medium hover:bg-gray-50"
        >
          <Eye className="h-4 w-4" /> Preview Public Profile
        </Link>
        <Link
          href="/vendor/menu"
          className="inline-flex items-center gap-1.5 rounded-xl border border-charcoal/15 bg-white px-3 py-2 text-xs font-medium hover:bg-gray-50"
        >
          <UtensilsCrossed className="h-4 w-4" /> Menu & Packages
        </Link>
      </div>

      <form
        action={saveVendorOnboardingAction}
        className="mt-6 space-y-4 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card"
      >
        <h2 className="font-semibold text-forest-deep">
          Business Information
        </h2>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="text-xs font-medium">Business name *</label>
            <input
              name="business_name"
              defaultValue={vendor.business_name || ""}
              required
              className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
            />
          </div>

          <div>
            <label className="text-xs font-medium">Business type</label>

            {isVerified ? (
              <>
                <input
                  value={
                    BUSINESS_TYPES.find(
                      (b) => b.value === vendor.business_type
                    )?.label || vendor.business_type || ""
                  }
                  disabled
                  className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 bg-gray-50 px-3 text-sm text-muted"
                />
                <p className="mt-1 text-xs text-muted">
                  <ShieldCheck className="mr-1 inline h-3.5 w-3.5" />
                  Locked after verification. Contact admin if this needs to
                  change.
                </p>
              </>
            ) : (
              <select
                name="business_type"
                defaultValue={vendor.business_type || "individual_caterer"}
                className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm"
              >
                {BUSINESS_TYPES.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div>
          <label className="text-xs font-medium">Description</label>
          <textarea
            name="description"
            rows={3}
            defaultValue={vendor.description || ""}
            className="mt-1 w-full rounded-xl border border-charcoal/15 p-3 text-sm"
          />
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="text-xs font-medium">City</label>
            <input
              name="city"
              defaultValue={vendor.city || ""}
              className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium">District</label>
            <input
              name="district"
              defaultValue={vendor.district || ""}
              className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium">Phone</label>
            <input
              name="phone"
              defaultValue={vendor.phone || ""}
              className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="text-xs font-medium">Min order quantity</label>
            <input
              name="min_order_quantity"
              type="number"
              min={0}
              defaultValue={vendor.min_order_quantity ?? ""}
              className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium">Lead time (hours)</label>
            <input
              name="lead_time_hours"
              type="number"
              min={0}
              defaultValue={vendor.lead_time_hours ?? ""}
              className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium">Years of experience</label>
            <input
              name="years_experience"
              type="number"
              min={0}
              defaultValue={vendor.years_experience ?? ""}
              className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          className="rounded-xl bg-forest px-5 py-2.5 text-sm font-medium text-white"
        >
          Save Business Info
        </button>
      </form>

      <div className="mt-6 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
        <h2 className="flex items-center gap-2 font-semibold text-forest-deep">
          <FileText className="h-4 w-4" /> Verification Documents
        </h2>
        <p className="mt-1 text-xs text-muted">
          Upload trade license, NID, food safety certificate etc. Required
          documents depend on your business type.
        </p>

        <form
          action={uploadVendorDocumentAction}
          className="mt-3 flex flex-wrap items-end gap-3"
        >
          <div>
            <label className="text-xs font-medium">Document type</label>
            <select
              name="document_type"
              className="mt-1 h-10 rounded-xl border border-charcoal/15 bg-white px-3 text-sm"
            >
              <option value="trade_license">Trade License</option>
              <option value="nid">NID / Owner ID</option>
              <option value="food_safety">Food Safety Certificate</option>
              <option value="tin">TIN / Tax</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="min-w-[180px] flex-1">
            <label className="text-xs font-medium">
              File (PDF/JPG/PNG, max 5MB)
            </label>
            <input
              name="file"
              type="file"
              required
              accept="application/pdf,image/jpeg,image/png,image/webp"
              className="mt-1 block w-full text-xs"
            />
          </div>

          <button
            type="submit"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-forest px-4 text-sm font-medium text-white"
          >
            <Upload className="h-4 w-4" /> Upload
          </button>
        </form>

        {docs.length > 0 && (
          <ul className="mt-4 space-y-2 text-sm">
            {docs.map((d) => (
              <li
                key={d.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-charcoal/10 px-3 py-2"
              >
                <span className="font-medium">
                  {String(d.document_type || "Document").replace(/_/g, " ")}
                  <span className="text-xs text-muted">
                    {" "}({String(d.status || "submitted")})
                  </span>
                </span>
                {d.display_url ? (
                  <a
                    href={d.display_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-emerald-700 underline"
                  >
                    Open
                  </a>
                ) : (
                  <span className="text-xs text-muted">No link</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-6 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
        <h2 className="flex items-center gap-2 font-semibold text-forest-deep">
          <ShieldCheck className="h-4 w-4" /> Submit for Verification
        </h2>

        {isVerified ? (
          <p className="mt-2 text-sm text-emerald-700">
            Your business is verified. You can now receive orders and submit
            quotations.
          </p>
        ) : isSubmitted ? (
          <p className="mt-2 text-sm text-amber-800">
            Your application is currently under review. You will be notified
            when admin updates your status.
          </p>
        ) : (
          <>
            <p className="mt-1 text-sm text-muted">
              After submitting, admin will review your business info and
              documents. Pending vendors can browse requests but cannot submit
              quotations until approved.
            </p>
            <form action={submitVendorVerificationAction} className="mt-3">
              <button
                type="submit"
                className="rounded-xl bg-forest px-5 py-2.5 text-sm font-medium text-white"
              >
                Submit for Verification
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
