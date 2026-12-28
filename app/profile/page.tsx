import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateCustomerProfileAction } from "@/lib/actions/customer-profile";

export const dynamic = "force-dynamic";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: any;
}) {
  const params = await Promise.resolve(searchParams);
  const supabase: any = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10">
        <div className="rounded-2xl border border-charcoal/10 bg-white p-6">
          <h1 className="text-xl font-semibold text-forest-deep">
            Profile unavailable
          </h1>
          <p className="mt-2 text-sm text-muted">
            Your profile record could not be found.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 pb-12 sm:py-9">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-forest-deep">
            Edit Profile
          </h1>
          <p className="mt-1 text-sm text-muted">
            Manage your public identity on CaterHub.
          </p>
        </div>

        <Link
          href={`/customers/${user.id}`}
          className="rounded-xl border border-charcoal/15 bg-white px-4 py-2.5 text-sm font-medium text-forest"
        >
          View Public Profile →
        </Link>
      </div>

      {params?.saved && (
        <div className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
          Profile updated successfully.
        </div>
      )}

      {params?.error && (
        <div className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {params.error === "invalid_image"
            ? "Please upload a JPG, PNG or WebP image under 5 MB."
            : params.error === "upload_failed"
            ? "Image upload failed. Please try again."
            : params.error === "profile_unavailable"
            ? "Your profile could not be loaded."
            : "Could not update your profile. Please try again."}
        </div>
      )}

      <form
        action={updateCustomerProfileAction}
        encType="multipart/form-data"
        className="space-y-6 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-7"
      >
        <section>
          <h2 className="text-base font-semibold text-forest-deep">
            Profile appearance
          </h2>

          <div className="mt-3">
            {profile.cover_url ? (
              <img
                src={profile.cover_url}
                alt="Current cover"
                className="h-36 w-full rounded-xl object-cover"
              />
            ) : (
              <div className="flex h-32 items-center justify-center rounded-xl bg-[#E9EFE8] text-sm text-muted">
                No cover photo added
              </div>
            )}

            <label className="mt-3 block text-sm font-medium">
              Cover photo
              <input
                type="file"
                name="cover"
                accept="image/png,image/jpeg,image/webp"
                className="mt-2 block w-full text-sm"
              />
            </label>

            {profile.cover_url && (
              <label className="mt-2 flex items-center gap-2 text-sm text-muted">
                <input type="checkbox" name="remove_cover" />
                Remove current cover
              </label>
            )}
          </div>

          <div className="mt-5 flex items-center gap-4">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt="Profile photo"
                className="h-20 w-20 rounded-2xl object-cover"
              />
            ) : (
              <div className="grid h-20 w-20 place-items-center rounded-2xl bg-[#E9EFE8] text-2xl font-semibold text-forest">
                {(profile.full_name || "C").charAt(0).toUpperCase()}
              </div>
            )}

            <label className="min-w-0 flex-1 text-sm font-medium">
              Profile photo
              <input
                type="file"
                name="avatar"
                accept="image/png,image/jpeg,image/webp"
                className="mt-2 block w-full text-xs"
              />
            </label>
          </div>

          {profile.avatar_url && (
            <label className="mt-2 flex items-center gap-2 text-sm text-muted">
              <input type="checkbox" name="remove_avatar" />
              Remove current photo
            </label>
          )}
        </section>

        <div className="border-t border-charcoal/10" />

        <section className="space-y-4">
          <h2 className="text-base font-semibold text-forest-deep">
            Basic information
          </h2>

          <label className="block text-sm font-medium">
            Account type
            <select
              name="customer_type"
              defaultValue={profile.customer_type || "individual"}
              className="mt-2 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3"
            >
              <option value="individual">Individual</option>
              <option value="organization">Organization</option>
            </select>
          </label>

          <label className="block text-sm font-medium">
            Full name
            <input
              name="full_name"
              defaultValue={profile.full_name || ""}
              className="mt-2 h-11 w-full rounded-xl border border-charcoal/15 px-3"
            />
          </label>

          <label className="block text-sm font-medium">
            Phone
            <input
              name="phone"
              defaultValue={profile.phone || ""}
              className="mt-2 h-11 w-full rounded-xl border border-charcoal/15 px-3"
            />
            <span className="mt-1 block text-xs text-muted">
              Your phone number is not displayed on your public profile.
            </span>
          </label>

          <label className="block text-sm font-medium">
            City
            <input
              name="city"
              defaultValue={profile.city || ""}
              placeholder="e.g. Dhaka"
              className="mt-2 h-11 w-full rounded-xl border border-charcoal/15 px-3"
            />
          </label>

          <label className="block text-sm font-medium">
            About
            <textarea
              name="about"
              defaultValue={profile.about || ""}
              rows={4}
              placeholder="Tell others a little about yourself..."
              className="mt-2 w-full rounded-xl border border-charcoal/15 p-3"
            />
          </label>
        </section>

        <div className="border-t border-charcoal/10" />

        <section className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-forest-deep">
              Organization details
            </h2>
            <p className="mt-1 text-xs text-muted">
              Fill these fields if your account represents an organization.
            </p>
          </div>

          <label className="block text-sm font-medium">
            Organization name
            <input
              name="org_name"
              defaultValue={profile.org_name || ""}
              placeholder="Organization name"
              className="mt-2 h-11 w-full rounded-xl border border-charcoal/15 px-3"
            />
          </label>

          <label className="block text-sm font-medium">
            Organization type
            <select
              name="org_type"
              defaultValue={profile.org_type || "other"}
              className="mt-2 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3"
            >
              <option value="corporate">Corporate Company</option>
              <option value="university">University / Institution</option>
              <option value="ngo">NGO / Non-profit</option>
              <option value="government">Government / Public Institution</option>
              <option value="other">Other</option>
            </select>
          </label>

          <label className="block text-sm font-medium">
            Contact person
            <input
              name="contact_person"
              defaultValue={profile.contact_person || ""}
              placeholder="Contact person's name"
              className="mt-2 h-11 w-full rounded-xl border border-charcoal/15 px-3"
            />
          </label>
        </section>

        <div className="flex flex-col-reverse gap-3 border-t border-charcoal/10 pt-5 sm:flex-row sm:justify-between">
          <Link
            href={`/customers/${user.id}`}
            className="rounded-xl border border-charcoal/15 px-5 py-3 text-center text-sm font-medium"
          >
            Cancel
          </Link>

          <button
            type="submit"
            className="rounded-xl bg-forest px-6 py-3 text-sm font-semibold text-white hover:bg-forest-deep"
          >
            Save Profile
          </button>
        </div>
      </form>
    </main>
  );
}