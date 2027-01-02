
import { activeVendor } from "@/lib/active-vendor";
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
  const supabase: any = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [{ data: profile }, { data: vendorMembership, error: membershipError }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, phone, avatar_url, customer_type, org_name, org_type, contact_person, cover_url, city, about, preferences")
      .eq("id", user.id)
      .maybeSingle(),
    activeVendor(supabase.from("vendor_members").select("vendor_id"), user.id),
  ]);

  if (vendorMembership?.vendor_id) redirect("/vendor/profile-builder");

  if (membershipError || !profile) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10">
        <div className="rounded-2xl border border-charcoal/10 bg-white p-4 sm:p-6">
          <h1 className="text-xl font-semibold text-forest-deep">
            Profile unavailable
          </h1>
          <p className="mt-2 text-sm text-muted">
            Could not load your profile. Please retry.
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
            Edit Profile
          </h1>
          <p className="mt-1 text-sm text-muted">
            Manage your public identity on CaterHub.
          </p>
        </div>

        <Link href={`/customers/${user.id}`} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-charcoal/15 bg-white px-4 py-2.5 text-sm font-medium text-forest">View Public Profile →</Link>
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

          {profile.customer_type !== "organization" && <label className="block text-sm font-medium">Full name<input name="full_name" defaultValue={profile.full_name || ""} className="mt-2 h-11 w-full rounded-xl border border-charcoal/15 px-3" /></label>}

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

          {profile.customer_type !== "organization" && <label className="block text-sm font-medium">About<textarea name="about" defaultValue={profile.about || ""} rows={4} placeholder="Tell others a little about yourself..." className="mt-2 w-full rounded-xl border border-charcoal/15 p-3" /></label>}
        </section>

        <div className="border-t border-charcoal/10" />

        {profile.customer_type === "organization" && <section className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-forest-deep">
              Organization Details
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
        </section>}

        <section id="preferences" className="space-y-4 border-t border-charcoal/10 pt-5">
          <div><h2 className="text-base font-semibold text-forest-deep">Preferences</h2><p className="mt-1 text-xs text-muted">Help CaterHub remember what works best for your events.</p></div>
          <label className="block text-sm font-medium">Preferred cuisines<input name="preferred_cuisines" defaultValue={Array.isArray(profile.preferences?.preferred_cuisines) ? profile.preferences.preferred_cuisines.join(", ") : ""} placeholder="Bangladeshi, Chinese, Indian" className="mt-2 h-11 w-full rounded-xl border border-charcoal/15 px-3" /><span className="mt-1 block text-xs text-muted">Separate multiple choices with commas.</span></label>
          <label className="block text-sm font-medium">Dietary requirements<input name="dietary_requirements" defaultValue={Array.isArray(profile.preferences?.dietary_requirements) ? profile.preferences.dietary_requirements.join(", ") : ""} placeholder="Vegetarian, halal, low spice" className="mt-2 h-11 w-full rounded-xl border border-charcoal/15 px-3" /></label>
          <label className="block text-sm font-medium">Event types<input name="event_types" defaultValue={Array.isArray(profile.preferences?.event_types) ? profile.preferences.event_types.join(", ") : ""} placeholder="Wedding, corporate, birthday" className="mt-2 h-11 w-full rounded-xl border border-charcoal/15 px-3" /></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">Typical budget range<select name="budget_range" defaultValue={profile.preferences?.budget_range || ""} className="mt-2 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3"><option value="">Not specified</option><option value="Under ৳10,000">Under ৳10,000</option><option value="৳10,000–৳30,000">৳10,000–৳30,000</option><option value="৳30,000–৳75,000">৳30,000–৳75,000</option><option value="৳75,000–৳150,000">৳75,000–৳150,000</option><option value="৳150,000+">৳150,000+</option></select></label>
            <label className="block text-sm font-medium">Preferred service area<input name="preferred_service_area" defaultValue={profile.preferences?.preferred_service_area || ""} placeholder="e.g. Gulshan, Dhaka" className="mt-2 h-11 w-full rounded-xl border border-charcoal/15 px-3" /></label>
          </div>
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
