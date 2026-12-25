import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { acceptQuotationAction } from "@/lib/actions/quotation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatBDT } from "@/lib/utils";

export const dynamic = "force-dynamic";

type QuoteVersionItem = { description: string; quantity: number; unit_price: number };
type QuoteRow = {
  id: string;
  vendor_id: string;
  status: string;
  total_amount: number;
  valid_until: string | null;
  payment_terms: string | null;
  special_conditions: string | null;
  current_version_id: string | null;
  vendors?: { business_name?: string; slug?: string; tagline?: string | null } | null;
};

export default async function CustomerRfqComparePage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: req } = await supabase
    .from("quotation_requests")
    .select("*")
    .eq("id", params.id)
    .single();

  if (!req) notFound();
  if (req.customer_id !== user.id) redirect("/dashboard");

  const { data: quotes } = await supabase
    .from("quotations")
    .select("id, vendor_id, status, total_amount, valid_until, payment_terms, special_conditions, current_version_id, vendors(business_name, slug, tagline)")
    .eq("quotation_request_id", req.id)
    .order("total_amount", { ascending: true });

  const list = (quotes ?? []) as QuoteRow[];

  // Fetch items for current versions
  const versionIds = list.map((q) => q.current_version_id).filter(Boolean) as string[];
  const { data: allItems } = versionIds.length
    ? await supabase
        .from("quotation_items")
        .select("quotation_version_id, description, quantity, unit_price")
        .in("quotation_version_id", versionIds)
    : { data: [] };

  const itemsByVersion: Record<string, QuoteVersionItem[]> = {};
  for (const it of (allItems ?? []) as (QuoteVersionItem & { quotation_version_id: string })[]) {
    const arr = itemsByVersion[it.quotation_version_id] ?? [];
    arr.push(it);
    itemsByVersion[it.quotation_version_id] = arr;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link href="/dashboard" className="text-sm text-forest hover:underline">â† Back to dashboard</Link>
      <h1 className="mt-4 text-2xl font-semibold text-forest-deep">Compare Quotations</h1>
      <p className="mt-1 text-sm text-muted">
        {req.event_type} â€¢ {req.guest_count} guests â€¢ {req.event_date} â€¢ {req.event_location}
      </p>

      {list.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-charcoal/15 bg-white p-10 text-center text-sm text-muted">
          No quotations received yet. Caterers will submit offers soon.
        </div>
      ) : (
        <>
          {/* Side-by-side comparison table on desktop */}
          <div className="mt-6 hidden overflow-x-auto rounded-2xl border border-charcoal/10 bg-white shadow-card lg:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-charcoal/10 bg-cream/60">
                <tr>
                  <th className="p-4 font-medium text-muted">Criteria</th>
                  {list.map((q) => (
                    <th key={q.id} className="p-4">
                      <p className="font-semibold text-forest-deep">{q.vendors?.business_name ?? "Caterer"}</p>
                      <Badge variant={q.status === "accepted" ? "success" : "default"} className="mt-1">
                        {q.status}
                      </Badge>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/10">
                <tr>
                  <td className="p-4 text-muted">Total Price</td>
                  {list.map((q) => (
                    <td key={q.id} className="p-4 font-semibold text-forest">
                      {formatBDT(Number(q.total_amount))}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-muted">Per Person</td>
                  {list.map((q) => (
                    <td key={q.id} className="p-4">
                      {req.guest_count > 0
                        ? formatBDT(Math.round(Number(q.total_amount) / req.guest_count))
                        : "â€”"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-muted">Included Items</td>
                  {list.map((q) => {
                    const items = q.current_version_id ? itemsByVersion[q.current_version_id] ?? [] : [];
                    return (
                      <td key={q.id} className="p-4 text-xs text-muted">
                        {items.length > 0
                          ? items.map((it, i) => <div key={i}>â€¢ {it.description} Ã— {Number(it.quantity)}</div>)
                          : "See quote details"}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="p-4 text-muted">Payment Terms</td>
                  {list.map((q) => (
                    <td key={q.id} className="p-4 text-xs">{q.payment_terms ?? "Standard"}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-muted">Valid Until</td>
                  {list.map((q) => (
                    <td key={q.id} className="p-4 text-xs">{q.valid_until ?? "Not specified"}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-muted">Conditions</td>
                  {list.map((q) => (
                    <td key={q.id} className="p-4 text-xs">{q.special_conditions ?? "â€”"}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-muted">Action</td>
                  {list.map((q) => (
                    <td key={q.id} className="p-4">
                      {q.status === "accepted" ? (
                        <p className="text-sm font-medium text-forest">âœ“ Accepted</p>
                      ) : q.status === "sent" || q.status === "draft" ? (
                        <form action={acceptQuotationAction}>
                          <input type="hidden" name="quotation_id" value={q.id} />
                          <Button type="submit" size="sm">Accept Quotation</Button>
                        </form>
                      ) : (
                        <span className="text-xs text-muted">Closed</span>
                      )}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="mt-6 grid gap-6 lg:hidden">
            {list.map((q) => {
              const perPerson = req.guest_count > 0 ? Number(q.total_amount) / req.guest_count : 0;
              const isAccepted = q.status === "accepted";
              const canAccept = q.status === "sent" || q.status === "draft";
              return (
                <div key={q.id} className={`rounded-2xl border bg-white p-6 shadow-card ${isAccepted ? "border-forest ring-2 ring-forest/20" : "border-charcoal/10"}`}>
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-forest-deep">{q.vendors?.business_name ?? "Caterer"}</h2>
                    <Badge variant={isAccepted ? "success" : "default"}>{q.status}</Badge>
                  </div>
                  <p className="mt-4 text-2xl font-bold text-forest">{formatBDT(Number(q.total_amount))}</p>
                  <p className="text-xs text-muted">â‰ˆ {formatBDT(Math.round(perPerson))} / guest</p>
                  <dl className="mt-4 space-y-2 text-xs text-muted">
                    <div><dt className="inline font-medium text-charcoal">Valid until: </dt><dd className="inline">{q.valid_until ?? "Not specified"}</dd></div>
                    <div><dt className="inline font-medium text-charcoal">Payment terms: </dt><dd className="inline">{q.payment_terms ?? "Standard"}</dd></div>
                  </dl>
                  <div className="mt-6 border-t border-charcoal/10 pt-4">
                    {isAccepted ? (
                      <p className="text-center text-sm font-medium text-forest">âœ“ Accepted</p>
                    ) : canAccept ? (
                      <form action={acceptQuotationAction}>
                        <input type="hidden" name="quotation_id" value={q.id} />
                        <Button type="submit" className="w-full">Accept Quotation</Button>
                      </form>
                    ) : (
                      <p className="text-center text-xs text-muted">Closed</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
