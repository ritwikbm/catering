import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { MapPin, Building2, User as UserIcon, MessageSquare, ShieldAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const ORG_TYPE_LABEL: Record<string, string> = {
  corporate: "Corporate Company",
  university: "University / Institution",
  ngo: "NGO / Non-profit",
  government: "Government / Public Institution",
  other: "Organization",
};

export default async function CustomerPublicProfilePage({ params }: { params: any }) {
  const resolved = await Promise.resolve(params);
  const id = String(resolved?.id || "");

  const supabase: any = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: rows } = await supabase.rpc("get_customer_public_profile", { p_customer_id: id });
  const profile: any = Array.isArray(rows) ? rows[0] : null;

  if (!profile) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-2xl border border-charcoal/10 bg-white p-8 text-center shadow-card">
          <ShieldAlert className="mx-auto h-10 w-10 text-muted" />
          <h1 className="mt-3 text-xl font-semibold text-forest-deep">Profile not accessible</h1>
          <p className="mt-1 text-sm text-muted">
            You can view this customer&apos;s profile only if you have a request, quotation, order, or chat with them.
          </p>
          <Link href="/dashboard" className="mt-4 inline-block rounded-xl bg-forest px-4 py-2 text-sm font-medium text-white">Back to Dashboard</Link>
        </div>
      </div>
    );
  }

  const isOrg = String(profile.customer_type || "individual") === "organization";
  const displayName = isOrg
    ? profile.org_name || profile.contact_person || "Organization"
    : profile.full_name || "Customer";
  const isSelf = profile.id === user.id;

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      {/* Cover */}
      <div className="overflow-hidden rounded-3xl border border-charcoal/10 bg-white shadow-card">
        <div className="relative h-32 w-full md:h-40">
          {profile.cover_url ? (
            <img src={profile.cover_url} alt="Cover" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-r from-forest via-forest-deep to-forest/80 text-white">
              {isOrg ? <Building2 className="h-10 w-10 opacity-60" /> : <UserIcon className="h-10 w-10 opacity-60" />}
            </div>
          )}
        </div>

        <div className="relative px-6 pb-6">
          <div className="-mt-10 flex items-end gap-4">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt="Avatar" className="h-20 w-20 rounded-2xl border-4 border-white bg-white object-cover shadow-md" />
            ) : (
              <div className="grid h-20 w-20 place-items-center rounded-2xl border-4 border-white bg-forest text-2xl font-bold text-white shadow-md">
                {isOrg ? <Building2 className="h-8 w-8" /> : String(displayName).charAt(0).toUpperCase()}
              </div>
            )}
            <div className="pb-1">
              <h1 className="text-2xl font-bold text-forest-deep">{displayName}</h1>
              <p className="text-xs text-muted">
                {isOrg
                  ? ORG_TYPE_LABEL[String(profile.org_type || "")] || "Organization"
                  : "Individual Customer"}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-charcoal/10 pt-4 text-sm text-muted">
            {profile.city && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4" /> {profile.city}
              </span>
            )}
            {isOrg && profile.contact_person && (
              <span className="text-xs">Contact: {profile.contact_person}</span>
            )}
            {profile.created_at && (
              <span className="text-xs">Joined {new Date(profile.created_at).toLocaleDateString("en-BD")}</span>
            )}
          </div>

          {profile.about && (
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-charcoal">
              {profile.about}
            </p>
          )}

          {!isSelf && (
            <div className="mt-5 flex flex-wrap gap-2">
              <Link
                href={`/messages?with=${profile.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-sm font-medium text-white hover:bg-forest-deep"
              >
                <MessageSquare className="h-4 w-4" /> Message
              </Link>
            </div>
          )}
          {isSelf && (
            <div className="mt-5">
              <Link href="/profile" className="text-xs text-emerald-700 underline">Edit my profile</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}