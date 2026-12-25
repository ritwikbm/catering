import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatBDT } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Recipient = { id: string; status: string; vendors?: { business_name?: string } | null };
type QuoteRequest = {
  id: string;
  event_type: string;
  event_date: string;
  event_location: string;
  guest_count: number;
  status: string;
  quotation_recipients: Recipient[] | null;
};
type OrderRow = {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  grand_total: number;
  event_type: string | null;
  event_date: string | null;
  vendors?: { business_name?: string } | null;
};
type FavRow = {
  id: string;
  vendor_id: string;
  vendors?: { business_name?: string; slug?: string; city?: string } | null;
};

export default async function CustomerDashboard({
  searchParams,
}: {
  searchParams?: { quote?: string };
}) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, phone")
    .eq("id", user.id)
    .single();

  const [{ data: requests }, { data: orders }, { data: favourites }] = await Promise.all([
    supabase
      .from("quotation_requests")
      .select("id, event_type, event_date, event_location, guest_count, status, quotation_recipients(id, status, vendors(business_name))")
      .eq("customer_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("orders")
      .select("id, order_number, status, payment_status, grand_total, event_type, event_date, vendors(business_name)")
      .eq("customer_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("favourites")
      .select("id, vendor_id, vendors(business_name, slug, city)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  const reqList = (requests ?? []) as QuoteRequest[];
  const orderList = (orders ?? []) as OrderRow[];
  const favList = (favourites ?? []) as FavRow[];

  const activeRequests = reqList.filter((r) => r.status === "open" || r.status === "converted").length;
  const activeBookings = orderList.filter((o) => !["completed", "cancelled", "refunded"].includes(String(o.status))).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-forest-deep">
            Welcome{profile?.full_name ? `, ${profile.full_name}` : ""}
          </h1>
          <p className="mt-1 text-muted">Manage your catering requests, quotations, and bookings.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/caterers"><Button variant="secondary">Find Caterers</Button></Link>
          <Link href="/quote"><Button>New Quote Request</Button></Link>
        </div>
      </div>

      {searchParams?.quote === "submitted" && (
        <div className="mt-5 rounded-2xl bg-forest-soft px-4 py-3 text-sm text-forest">
          Your quotation request has been submitted to the selected caterers.
        </div>
      )}

      {/* Overview stats */}
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
          <p className="text-xs text-muted">Quote Requests</p>
          <p className="mt-1 text-2xl font-semibold text-forest">{activeRequests}</p>
        </div>
        <div className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
          <p className="text-xs text-muted">Active Bookings</p>
          <p className="mt-1 text-2xl font-semibold text-forest">{activeBookings}</p>
        </div>
        <div className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
          <p className="text-xs text-muted">Saved Caterers</p>
          <p className="mt-1 text-2xl font-semibold text-forest">{favList.length}</p>
        </div>
      </div>

      {/* Quote Requests */}
      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-forest-deep">My Quote Requests</h2>
        </div>
        {reqList.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-charcoal/15 bg-white p-8 text-center">
            <p className="font-medium text-forest-deep">You haven&apos;t requested any quotations yet.</p>
            <p className="mt-1 text-sm text-muted">Tell us about your event and receive competitive quotes from verified caterers.</p>
            <Link href="/quote" className="mt-4 inline-block"><Button>Request a Quote</Button></Link>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {reqList.map((r) => {
              const recipients = r.quotation_recipients ?? [];
              const quotedCount = recipients.filter((x) => x.status === "quoted").length;
              return (
                <div key={r.id} className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-forest-deep">
                        {r.event_type} â€¢ {r.guest_count} guests
                      </p>
                      <p className="mt-1 text-sm text-muted">{r.event_date} â€” {r.event_location}</p>
                      <p className="mt-1 text-xs text-muted">
                        Sent to {recipients.length} caterer(s) â€¢ {quotedCount} quotation(s) received
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={r.status === "converted" ? "success" : "default"}>
                        {r.status}
                      </Badge>
                      <Link href={`/dashboard/requests/${r.id}`}>
                        <Button size="sm" variant="secondary">Compare Quotations</Button>
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Bookings */}
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-forest-deep">My Bookings</h2>
        {orderList.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-charcoal/15 bg-white p-8 text-center text-sm text-muted">
            No bookings yet. Accept a quotation to create your first booking.
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {orderList.map((o) => (
              <Link key={o.id} href={`/orders/${o.id}`} className="block rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card hover:border-forest/40">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium text-forest-deep">{o.order_number} â€” {o.vendors?.business_name ?? "Caterer"}</p>
                    <p className="text-sm text-muted">{o.event_type ?? "Catering"} â€¢ {o.event_date ?? ""}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-forest">{formatBDT(Number(o.grand_total))}</p>
                    <p className="text-xs capitalize text-muted">
                      {String(o.status).replace(/_/g, " ")} â€¢ Payment: {String(o.payment_status).replace(/_/g, " ")}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Saved Caterers */}
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-forest-deep">Saved Caterers</h2>
        {favList.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-charcoal/15 bg-white p-8 text-center text-sm text-muted">
            You haven&apos;t saved any caterers yet. Explore profiles to bookmark your favourites.
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {favList.map((f) => (
              <div key={f.id} className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card">
                <p className="font-medium text-forest-deep">{f.vendors?.business_name ?? "Caterer"}</p>
                <p className="mt-1 text-xs text-muted">{f.vendors?.city ?? "Dhaka"}</p>
                {f.vendors?.slug && (
                  <Link href={`/caterers/${f.vendors.slug}`} className="mt-3 block">
                    <Button size="sm" variant="secondary" className="w-full">View Profile</Button>
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
