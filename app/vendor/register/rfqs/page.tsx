import { activeVendor } from "@/lib/active-vendor";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, MapPin, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function VendorRfqsPage() {
  const supabase: any = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: vm } = await activeVendor(supabase.from("vendor_members").select("vendor_id"), user.id);
  if (!vm?.vendor_id) redirect("/vendor/onboarding");
  const vendorId = String(vm.vendor_id);

  const [{ data: invitedRaw }, { data: publicRaw }, { data: myQuotesRaw }] = await Promise.all([
    supabase.from("quotation_recipients").select("quotation_request_id, quotation_requests(*)").eq("vendor_id", vendorId),
    supabase.from("quotation_requests").select("*").eq("is_public", true).eq("status", "open").order("created_at", { ascending: false }).limit(50),
    supabase.from("quotations").select("quotation_request_id, status").eq("vendor_id", vendorId),
  ]);

  const quoteMap = new Map<string, any>();
  ((myQuotesRaw ?? []) as any[]).forEach((q) => { if (q.quotation_request_id) quoteMap.set(q.quotation_request_id, q); });

  const all = new Map<string, any>();
  ((invitedRaw ?? []) as any[]).forEach((r) => { if (r.quotation_requests?.id) all.set(r.quotation_requests.id, { ...r.quotation_requests, invited: true }); });
  ((publicRaw ?? []) as any[]).forEach((qr) => { if (!all.has(qr.id)) all.set(qr.id, { ...qr, invited: false }); });

  const rfqs = Array.from(all.values()).sort((a, b) => String(a.event_date || "").localeCompare(String(b.event_date || "")));

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-semibold text-forest-deep">Catering Requests</h1>
      <p className="mt-1 text-sm text-muted">Requests you have been invited to, and public requests that fit your business.</p>

      {rfqs.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-charcoal/10 bg-white p-6 text-sm text-muted shadow-card">No open requests available right now.</div>
      ) : (
        <div className="mt-5 space-y-3">
          {rfqs.map((qr) => {
            const quote = quoteMap.get(qr.id);
            return (
              <Link key={qr.id} href={`/vendor/rfqs/${qr.id}`} className="block rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card hover:border-forest/40">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-forest-deep">{qr.title || `${qr.event_type || "Catering"} request`}</p>
                      {qr.invited && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800">Invited</span>}
                      {quote && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-800">Quoted</span>}
                    </div>
                    <p className="mt-1 text-xs text-muted">{qr.event_type} • {qr.event_date}</p>
                    <p className="mt-1 inline-flex items-center gap-3 text-xs text-muted">
                      <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" />{qr.guest_count} guests</span>
                      <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{qr.event_location}</span>
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}