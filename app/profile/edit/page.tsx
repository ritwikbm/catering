
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateCustomerProfileAction } from "@/lib/actions/customer-profile";
import { ImageUploadField } from "@/components/shared/image-upload-field";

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

  const [{ data: profile }, { data: vendorMembership }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, phone, avatar_url, customer_type, org_name, org_type, contact_person, cover_url, city, about")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("vendor_members")
      .select("vendor_id")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .limit(1)
      .maybeSingle(),
  ]);

  if (!profile) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10">
        <div className="rounded-2xl border border-charcoal/10 bg-white p-4 sm:p-6">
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
    <main className="mx-auto max-w-3xl px-3 py-5 pb-12 sm:px-5 sm:py-9">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-forest-deep">
            Edit Personal Profile
          </h1>
          <p className="mt-1 text-sm text-muted">
            Manage your public identity on CaterHub.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {vendorMembership?.vendor_id && (
            <Link
              href="/vendor/profile-builder"
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-charcoal/15 bg-white px-4 py-2.5 text-sm font-medium text-forest"
            >
              Business Profile
            </Link>
          )}
          <Link
            href="/profile/settings"
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-charcoal/15 bg-white px-4 py-2.5 text-sm font-medium text-forest"
          >
            Settings
          </Link>
          <Link
            href={`/customers/${user.id}`}
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-charcoal/15 bg-white px-4 py-2.5 text-sm font-medium text-forest"
          >
            View Public Profile →
          </Link>
        </div>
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
        <section className="space-y-5">
          <div>
            <h2 className="text-base font-semibold text-forest-deep">
              Profile appearance
            </h2>
            <p className="mt-1 text-xs text-muted">
              Add photos to make your profile recognizable.
            </p>
          </div>

          <ImageUploadField
            name="cover"
            label="Cover photo"
            currentImages={profile.cover_url ? [profile.cover_url] : []}
            removalName="remove_cover"
            multiple={false}
            helperText="A wide photo works best. JPG, PNG or WebP · Max 5 MB."
          />

          <div className="border-t border-charcoal/10 pt-5">
            <ImageUploadField
              name="avatar"
              label="Profile photo"
              currentImages={profile.avatar_url ? [profile.avatar_url] : []}
              removalName="remove_avatar"
              multiple={false}
              helperText="Choose a clear photo. JPG, PNG or WebP · Max 5 MB."
            />
          </div>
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
              <option value="government">
                Government / Public Institution
              </option>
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
