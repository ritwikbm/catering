import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, MapPin, Users, Clock, Search, Sparkles, Filter } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatBDT } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function VendorDiscoverPage({ searchParams }: { searchParams?: any }) {
  const sp = (await Promise.resolve(searchParams)) || {};
  const q = String(sp?.q || "").trim();
  const location = String(sp?.location || "").trim();
  const eventType = String(sp?.event_type || "").trim();
  const guestMin = Number(sp?.guest_min || 0) || 0;
  const budgetMax = Number(sp?.budget_max || 0) || 0;
  const sort = String(sp?.sort || "relevance");

  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: vm } = await supabase.from("vendor_members")
    .select("vendor_id, vendors(business_type, city, district, service_categories)")
    .eq("user_id", user.id).eq("is_active", true).maybeSingle();
  if (!vm?.vendor_id) redirect("/vendor/onboarding");
  const vendorId = String(vm.vendor_id);
  const vendor: any = (vm as any).vendors || {};

  const { data: invitedRaw } = await supabase.from("quotation_recipients")
    .select("quotation_request_id").eq("vendor_id", vendorId);
  const invitedIds: string[] = ((invitedRaw ?? []) as any[])
    .map((r) => String(r.quotation_request_id || "")).filter(Boolean);

  const { data: quotesRaw } = await supabase.from("quotations")
    .select("quotation_request_id").eq("vendor_id", vendorId);
  const quotedIds = new Set(((quotesRaw ?? []) as any[]).map((q) => String(q.quotation_request_id || "")));

  let orFilter = "is_public.eq.true,status.eq.open";
  if (invitedIds.length) {
    orFilter = `is_public.eq.true,id.in.(${invitedIds.map((i) => `"${i}"`).join(",")})`;
  }

  let query = supabase.from("quotation_requests").select("*")
    .eq("status", "open")
    .or(orFilter)
    .order("event_date", { ascending: true })
    .limit(100);

  if (location) query = query.ilike("event_location", `%${location}%`);
  if (eventType) query = query.eq("event_type", eventType);
  if (guestMin > 0) query = query.gte("guest_count", guestMin);
  if (budgetMax > 0) query = query.lte("budget_max", budgetMax);

  const { data: raw } = await query;
  let list: any[] = (raw ?? []) as any[];

  if (q) {
    const ql = q.toLowerCase();
    list = list.filter((r) =>
      String(r.title || "").toLowerCase().includes(ql) ||
      String(r.additional_instructions || "").toLowerCase().includes(ql) ||
      String(r.event_type || "").toLowerCase().includes(ql)
    );
  }

  const vendorCats = (Array.isArray(vendor.service_categories) ? vendor.service_categories : [])
    .join(" ").toLowerCase();
  const vendorType = String(vendor.business_type || "").toLowerCase();
  const vendorCity = String(vendor.city || "").toLowerCase();
  const vendorDistrict = String(vendor.district || "").toLowerCase();

  const score = (r: any): number => {
    let s = 0;
    if (invitedIds.includes(String(r.id))) s += 1000;
    const reqType = String(r.event_type || "").toLowerCase();
    if (vendorCats && (vendorCats.includes(reqType) || reqType.includes(vendorType))) s += 100;
    const loc = String(r.event_location || "").toLowerCase();
    if (vendorCity && loc.includes(vendorCity)) s += 50;
    if (vendorDistrict && loc.includes(vendorDistrict)) s += 30;
    return s;
  };

  if (sort === "relevance") list = [...list].sort((a, b) => score(b) - score(a));
  else if (sort === "date") list = [...list].sort((a, b) => String(a.event_date || "").localeCompare(String(b.event_date || "")));
  else if (sort === "guests") list = [...list].sort((a, b) => Number(b.guest_count || 0) - Number(a.guest_count || 0));

  const eventTypes = ["Wedding", "Corporate Event", "Office Lunch", "Birthday / Party", "Conference", "Home Event", "Iftar / Ramadan", "Other"];

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="text-xl font-semibold text-forest-deep md:text-2xl">Discover Requests</h1>
      <p className="mt-1 text-xs text-muted">Find catering opportunities that match your business.</p>

      <form className="mt-4 space-y-3 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted" />
            <input name="q" defaultValue={q} placeholder="Search title, event or requirements..."
              className="h-10 w-full rounded-xl border border-charcoal/15 pl-9 pr-3 text-sm" />
          </div>
          <button type="submit" className="inline-flex items-center gap-1 rounded-xl bg-forest px-4 text-sm font-medium text-white">
            <Filter className="h-3.5 w-3.5" /> Apply
          </button>
        </div>

        <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
          <input name="location" defaultValue={location} placeholder="Location (e.g. Dhaka)"
            className="h-10 rounded-xl border border-charcoal/15 px-3 text-sm" />
          <select name="event_type" defaultValue={eventType}
            className="h-10 rounded-xl border border-charcoal/15 bg-white px-3 text-sm">
            <option value="">All event types</option>
            {eventTypes.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <input name="guest_min" type="number" min={0} defaultValue={guestMin || ""}
            placeholder="Minimum guests" className="h-10 rounded-xl border border-charcoal/15 px-3 text-sm" />
          <input name="budget_max" type="number" min={0} defaultValue={budgetMax || ""}
            placeholder="Max budget (BDT)" className="h-10 rounded-xl border border-charcoal/15 px-3 text-sm" />
          <select name="sort" defaultValue={sort}
            className="h-10 rounded-xl border border-charcoal/15 bg-white px-3 text-sm">
            <option value="relevance">Sort: Relevance</option>
            <option value="date">Sort: Event date</option>
            <option value="guests">Sort: Guest count</option>
          </select>
        </div>

        {(q || location || eventType || guestMin || budgetMax || sort !== "relevance") && (
          <Link href="/vendor/rfqs" className="inline-block text-xs text-emerald-700 underline">Clear filters</Link>
        )}
      </form>

      <p className="mt-3 text-xs text-muted">
        {list.length} {list.length === 1 ? "result" : "results"}
      </p>

      {list.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-charcoal/10 bg-white p-6 text-center text-sm text-muted shadow-card">
          No matching requests. Try relaxing your filters.
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          {list.map((r: any) => {
            const isInvited = invitedIds.includes(String(r.id));
            const alreadyQuoted = quotedIds.has(String(r.id));
            return (
              <Link key={String(r.id)} href={`/vendor/rfqs/${r.id}`}
                className="block rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card hover:border-forest/40 transition">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="font-semibold text-forest-deep">
                        {r.title || `${r.event_type || "Catering"} request`}
                      </h3>
                      {isInvited && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                          <Sparkles className="h-3 w-3" /> Direct
                        </span>
                      )}
                      {alreadyQuoted && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-800">
                          Quoted
                        </span>
                      )}
                    </div>
                    {r.event_type && <p className="mt-0.5 text-xs text-muted">{r.event_type}</p>}
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted">
                      {r.event_date && <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{r.event_date}</span>}
                      {r.guest_count && <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" />{r.guest_count} guests</span>}
                      {r.event_location && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{r.event_location}</span>}
                    </div>
                    {(r.budget_min || r.budget_max) && (
                      <p className="mt-1 text-xs text-muted">
                        Budget: {r.budget_min ? formatBDT(Number(r.budget_min)) : "—"} – {r.budget_max ? formatBDT(Number(r.budget_max)) : "—"}
                      </p>
                    )}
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