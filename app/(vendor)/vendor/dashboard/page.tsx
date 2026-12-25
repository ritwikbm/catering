import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatBDT } from "@/lib/utils";
import { getBusinessTypeLabel } from "@/lib/vendor-categories";

export const dynamic = "force-dynamic";

type Invited = {
  id: string;
  quotation_request_id: string;
  status: string;
  quotation_requests?: {
    event_type?: string;
    event_date?: string;
    guest_count?: number;
    event_location?: string;
  } | null;
};
type OrderRow = {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  grand_total: number;
  event_type: string | null;
};

export default async function VendorDashboard() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: member } = await supabase
    .from("vendor_members")
    .select("vendor_id, vendors(id, business_name, status, city, district, slug, business_type, tagline, description, phone, email, service_categories, approval_notes, onboarding_step)")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  const vendor = (member as { vendors?: {
    id: string; business_name: string; status: string; city: string; district: string;
    slug: string; business_type: string; tagline: string | null; description: string | null;
    phone: string | null; email: string | null; service_categories: string[] | null;
    approval_notes: string | null; onboarding_step: number;
  } } | null)?.vendors;

  if (!vendor) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <h1 className="text-2xl font-semibold text-forest-deep">Vendor Dashboard</h1>
        <p className="mt-2 text-muted">No catering business linked to this account yet.</p>
        <Link href="/vendor/onboarding" className="mt-4 inline-block">
          <Button>Start Vendor Onboarding</Button>
        </Link>
      </div>
    );
  }

  const [{ data: invited }, { data: orders }] = await Promise.all([
    supabase
      .from("quotation_recipients")
      .select("id, quotation_request_id, status, quotation_requests(event_type, event_date, guest_count, event_location)")
      .eq("vendor_id", vendor.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("orders")
      .select("id, order_number, status, payment_status, grand_total, event_type")
      .eq("vendor_id", vendor.id)
      .order("created_at", { ascending: false }),
  ]);

  const rfqs = (invited ?? []) as Invited[];
  const orderList = (orders ?? []) as OrderRow[];

  // Profile completion calculation
  const checks = [
    !!vendor.business_name,
    !!vendor.tagline,
    !!vendor.description,
    !!vendor.phone,
    !!vendor.email,
    (vendor.service_categories ?? []).length > 0,
  ];
  const completion = Math.round((checks.filter(Boolean).length / checks.length) * 100);

  const statusLabel = String(vendor.status).replace(/_/g, " ");
  const statusDesc =
    vendor.status === "draft"
      ? "Your onboarding is in draft. Complete all steps and submit for verification."
      : vendor.status === "pending_verification"
      ? "Your application is Under Review. An administrator will review your profile shortly."
      : vendor.status === "action_required"
      ? vendor.approval_notes || "Our team needs additional information to complete your verification."
      : vendor.status === "verified"
      ? "Congratulations! Your vendor profile is approved and publicly listed."
      : vendor.status === "rejected"
      ? vendor.approval_notes || "Your application was not approved at this time."
      : "Your account is currently suspended.";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold text-forest-deep">{vendor.business_name}</h1>
            <Badge variant={vendor.status === "verified" ? "success" : vendor.status === "action_required" ? "warning" : "outline"}>
              {statusLabel}
            </Badge>
            <Badge variant="outline">{getBusinessTypeLabel(vendor.business_type)}</Badge>
          </div>
          <p className="mt-1 text-sm text-muted">{vendor.city}, {vendor.district}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/vendor/onboarding"><Button variant="secondary">Edit Profile / Onboarding</Button></Link>
          <Link href="/vendor/menu"><Button>Menu & Packages</Button></Link>
          {vendor.status === "verified" && (
            <Link href={`/caterers/${vendor.slug}`}><Button variant="ghost">View Public Profile</Button></Link>
          )}
        </div>
      </div>

      {/* Status explanation banner */}
      <div className={`mt-5 rounded-2xl px-4 py-3 text-sm ${
        vendor.status === "verified"
          ? "bg-forest-soft text-forest"
          : vendor.status === "action_required" || vendor.status === "rejected"
          ? "bg-terracotta-soft text-terracotta"
          : "bg-amber-50 text-amber-800"
      }`}>
        {statusDesc}
        {(vendor.status === "draft" || vendor.status === "action_required") && (
          <div className="mt-2">
            <Link href="/vendor/onboarding" className="font-medium underline">Go to Onboarding / Update Information â†’</Link>
          </div>
        )}
      </div>

      {/* Overview stats */}
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
          <p className="text-xs text-muted">Profile Completion</p>
          <p className="mt-1 text-2xl font-semibold text-forest">{completion}%</p>
          <div className="mt-2 h-2 w-full rounded-full bg-forest-soft">
            <div className="h-2 rounded-full bg-forest" style={{ width: `${completion}%` }} />
          </div>
        </div>
        <div className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
          <p className="text-xs text-muted">Customer Requests</p>
          <p className="mt-1 text-2xl font-semibold text-forest">{rfqs.length}</p>
        </div>
        <div className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
          <p className="text-xs text-muted">Orders</p>
          <p className="mt-1 text-2xl font-semibold text-forest">{orderList.length}</p>
        </div>
      </div>

      {/* Customer Requests */}
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-forest-deep">Customer Requests & Quotations</h2>
        {rfqs.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            No quotation requests yet. Once customers submit RFQs, they will appear here.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {rfqs.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
                <div>
                  <p className="font-medium">{r.quotation_requests?.event_type} â€¢ {r.quotation_requests?.guest_count} guests</p>
                  <p className="mt-1 text-sm text-muted">{r.quotation_requests?.event_date} â€” {r.quotation_requests?.event_location}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="default">{r.status}</Badge>
                  <Link href={`/vendor/rfqs/${r.quotation_request_id}`}>
                    <Button size="sm">{r.status === "quoted" ? "Revise Quote" : "Send Quotation"}</Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Orders */}
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-forest-deep">Bookings</h2>
        {orderList.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No confirmed orders yet.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {orderList.map((o) => (
              <Link key={o.id} href={`/orders/${o.id}`} className="block rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card hover:border-forest/40">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium text-forest-deep">{o.order_number}</p>
                    <p className="text-sm text-muted">{o.event_type ?? "Catering"}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-forest">{formatBDT(Number(o.grand_total))}</p>
                    <p className="text-xs capitalize text-muted">{String(o.status).replace(/_/g, " ")} â€¢ Payment: {String(o.payment_status).replace(/_/g, " ")}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
