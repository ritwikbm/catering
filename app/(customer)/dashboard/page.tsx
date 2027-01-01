
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Search,
  ArrowRight,
  Plus,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { customerStatusLabel } from "@/lib/status-labels";

export const dynamic = "force-dynamic";

export default async function CustomerDashboardPage() {
  const supabase: any = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [{ data: roles }, { data: vm }] = await Promise.all([
    supabase.from("user_roles").select("role").eq("user_id", user.id),
    supabase
      .from("vendor_members")
      .select("vendor_id")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .maybeSingle(),
  ]);

  const roleList: string[] = (roles ?? []).map((r: any) =>
    String(r.role || "")
  );

  if (!roleList.includes("admin") && vm?.vendor_id && !roleList.includes("customer")) {
    redirect("/vendor/dashboard");
  }

  const { data: requestsRaw } = await supabase
    .from("quotation_requests")
    .select("id, title, event_type, event_date, guest_count, status, created_at")
    .eq("customer_id", user.id)
    .order("created_at", { ascending: false })
    .limit(5);

  const requests: any[] = requestsRaw ?? [];

  const displayName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split("@")[0] ||
    "there";

  const firstName = String(displayName).trim().split(/\s+/)[0];
  const hasActivity = requests.length > 0;

  return (
    <main className="mx-auto w-full max-w-5xl space-y-8 pb-5 sm:space-y-10">
      {/* Welcome and primary actions */}
      <section className="border-b border-[#EAE4DB] pb-6 sm:pb-7">
        <p className="text-xs font-medium text-[#89847C]">
          YOUR CATERHUB ACCOUNT
        </p>

        <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.045em] text-[#263A30] sm:text-[32px]">
              Hello, {firstName}.
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-[#77746E]">
              {hasActivity
                ? "Here’s what’s happening with your catering plans."
                : "Find a caterer, plan an event, or request offers for your next gathering."}
            </p>
          </div>

          <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:flex-wrap">
            <Link
              href="/caterers"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#263A30] px-4 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#1B3026] sm:w-auto"
            >
              <Search className="h-4 w-4" />
              Find caterers
            </Link>
            <Link
              href="/events/new"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#DED5C9] bg-white px-4 py-3 text-xs font-semibold text-[#39483D] transition-colors hover:bg-[#F6F2EC] sm:w-auto"
            >
              <Plus className="h-4 w-4" />
              Arrange Catering
            </Link>
          </div>
        </div>
      </section>

      {/* Requests */}
      <section>
        <SectionHeading
          title="Catering requests"
          description="Quotes and proposals you have requested."
          href={requests.length > 0 ? "/dashboard/activity?tab=requests" : undefined}
          linkLabel={requests.length > 0 ? "See all requests" : undefined}
        />

        {requests.length === 0 ? (
          <EmptySection
            title="No requests yet"
            description="When you request a custom menu or compare offers, your requests will appear here."
            actionHref="/quote"
            actionLabel="Create a request"
          />
        ) : (
          <div className="divide-y divide-[#F0EBE4] overflow-hidden rounded-xl border border-[#EAE4DB] bg-white">
            {requests.map((request) => (
              <Link
                key={request.id}
                href={`/dashboard/requests/${request.id}`}
                className="group flex min-h-[76px] min-w-0 items-center justify-between gap-3 px-3.5 py-3.5 transition-colors hover:bg-[#FCFAF7] sm:px-5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#263A30]">
                    {request.title ||
                      `${request.event_type || "Catering"} request`}
                  </p>
                  <p className="mt-1 flex flex-wrap gap-x-2 text-xs text-[#89847C]">
                    {request.event_date && <span>{request.event_date}</span>}
                    {request.guest_count ? (
                      <span>{request.guest_count} guests</span>
                    ) : null}
                    <span>{customerStatusLabel(request.status)}</span>
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#B7AEA2] transition-transform group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
        )}
      </section>

    </main>
  );
}

function SectionHeading({
  title,
  description,
  href,
  linkLabel,
}: {
  title: string;
  description: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-[#263A30]">{title}</h2>
        <p className="mt-1 text-sm leading-6 text-[#89847C]">{description}</p>
      </div>
      {href && linkLabel && (
        <Link
          href={href}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#A45D41] hover:text-[#263A30]"
        >
          {linkLabel}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}

function EmptySection({
  title,
  description,
  actionHref,
  actionLabel,
}: {
  title: string;
  description: string;
  actionHref: string;
  actionLabel: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-[#DED5C9] bg-white px-5 py-7 text-center">
      <p className="text-sm font-semibold text-[#263A30]">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-[#89847C]">
        {description}
      </p>
      <Link
        href={actionHref}
        className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#263A30] px-4 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#1B3026]"
      >
        {actionLabel}
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
