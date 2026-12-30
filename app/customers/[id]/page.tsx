import Link from "next/link";
import { redirect } from "next/navigation";
import {
  MapPin,
  Building2,
  User as UserIcon,
  MessageSquare,
  ShieldAlert,
  CalendarDays,
  Pencil,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const ORG_TYPE_LABEL: Record<string, string> = {
  corporate: "Corporate Company",
  university: "University / Institution",
  ngo: "NGO / Non-profit",
  government: "Government / Public Institution",
  other: "Organization",
};

export default async function CustomerPublicProfilePage({
  params,
}: {
  params: any;
}) {
  const resolved = await Promise.resolve(params);
  const id = String(resolved?.id || "");

  const supabase: any = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: rows } = await supabase.rpc(
    "get_customer_public_profile",
    { p_customer_id: id }
  );

  const profile: any = Array.isArray(rows) ? rows[0] : null;

  if (!profile) {
    return (
      <main className="mx-auto max-w-xl px-4 py-12">
        <div className="rounded-3xl border border-charcoal/10 bg-white p-8 text-center shadow-card">
          <ShieldAlert className="mx-auto h-10 w-10 text-muted" />
          <h1 className="mt-4 text-xl font-semibold text-forest-deep">
            Profile not accessible
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            You can view this customer's profile only if you have a request,
            quotation, order, or chat with them.
          </p>
          <Link
            href="/dashboard"
            className="mt-5 inline-flex rounded-xl bg-forest px-5 py-3 text-sm font-semibold text-white"
          >
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  const isOrg =
    String(profile.customer_type || "individual") === "organization";

  const displayName = isOrg
    ? profile.org_name || profile.contact_person || "Organization"
    : profile.full_name || "Customer";

  const isSelf = profile.id === user.id;

  return (
    <main className="min-h-screen bg-[#F7F7F2] px-3 py-5 sm:px-6 sm:py-9">
      <div className="mx-auto max-w-3xl">
        <div className="overflow-hidden rounded-3xl border border-charcoal/10 bg-white shadow-card">
          <div className="relative h-40 bg-[#E5EAE1] sm:h-56">
            {profile.cover_url ? (
              <img
                src={profile.cover_url}
                alt="Profile cover"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center bg-[#E8EDE5]">
                {isOrg ? (
                  <Building2 className="h-14 w-14 text-forest/20" />
                ) : (
                  <UserIcon className="h-14 w-14 text-forest/20" />
                )}
              </div>
            )}
          </div>

          <div className="px-5 pb-6 text-center sm:px-8 sm:pb-8">
            <div className="flex flex-col items-center gap-3">
              <div className="-mt-12 h-24 w-24 shrink-0 overflow-hidden rounded-full border-4 border-white bg-[#E9EFE8] shadow-md sm:-mt-14 sm:h-28 sm:w-28">
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-3xl font-bold text-forest">
                    {isOrg ? (
                      <Building2 className="h-10 w-10" />
                    ) : (
                      String(displayName).charAt(0).toUpperCase()
                    )}
                  </div>
                )}
              </div>

              <div className="min-w-0 w-full pb-1">
                <h1 className="break-words text-2xl font-bold text-forest-deep sm:text-3xl">
                  {displayName}
                </h1>
                <p className="mt-1 text-sm text-muted">
                  {isOrg
                    ? ORG_TYPE_LABEL[String(profile.org_type || "")] ||
                      "Organization"
                    : "Individual Customer"}
                </p>
              </div>

              <div className="flex justify-center gap-2 pb-1">
                {isSelf ? (
                  <Link
                    href="/profile"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    <Pencil className="h-4 w-4" />
                    Edit Profile
                  </Link>
                ) : (
                  <Link
                    href={`/messages?with=${profile.id}`}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    <MessageSquare className="h-4 w-4" />
                    Message
                  </Link>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-3 border-y border-charcoal/10 py-4 text-sm text-muted">
              {profile.city && (
                <span className="inline-flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  {profile.city}
                </span>
              )}

              {profile.created_at && (
                <span className="inline-flex items-center gap-2">
                  <CalendarDays className="h-4 w-4" />
                  Joined{" "}
                  {new Date(profile.created_at).toLocaleDateString("en-BD", {
                    month: "long",
                    year: "numeric",
                  })}
                </span>
              )}
            </div>

            {profile.about ? (
              <section className="pt-5">
                <h2 className="text-sm font-semibold text-forest-deep">
                  About
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-7 text-charcoal">
                  {profile.about}
                </p>
              </section>
            ) : (
              <section className="pt-5">
                <h2 className="text-sm font-semibold text-forest-deep">
                  About
                </h2>
                <p className="mt-2 text-sm text-muted">
                  No introduction added yet.
                </p>
              </section>
            )}

            {isOrg && profile.contact_person && (
              <section className="mt-5 rounded-2xl bg-[#F7F7F2] p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">
                  Organization contact
                </p>
                <p className="mt-1 text-sm font-semibold text-forest-deep">
                  {profile.contact_person}
                </p>
              </section>
            )}
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-muted">
          CaterHub customer profile
        </p>
      </div>
    </main>
  );
}