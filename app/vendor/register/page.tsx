import Link from "next/link";
import { Store } from "lucide-react";
import { registerVendorAction } from "@/lib/actions/vendor-register";

export const dynamic = "force-dynamic";

const BUSINESS_TYPES = [
  { value: "individual_caterer", label: "Individual Caterer" },
  { value: "catering_company", label: "Catering Company" },
  { value: "restaurant", label: "Restaurant" },
  { value: "home_based", label: "Home-Based Food Business" },
  { value: "hotel_banquet", label: "Hotel / Banquet" },
  { value: "event_management", label: "Event Management Company" },
];

export default async function VendorRegisterPage({
  searchParams,
}: {
  searchParams?: any;
}) {
  const sp = (await Promise.resolve(searchParams)) || {};
  const error = String(sp?.error || "");

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <div className="flex items-center gap-2">
        <Store className="h-5 w-5 text-forest" />
        <h1 className="text-2xl font-semibold text-forest-deep">
          Register Your Business
        </h1>
      </div>
      <p className="mt-1 text-sm text-muted">
        Join CaterHub BD as a catering business. You can complete verification after signup.
      </p>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error === "missing"
            ? "Please fill business name, email and password (6+ characters)."
            : decodeURIComponent(error)}
        </div>
      )}

      <form
        action={registerVendorAction}
        className="mt-5 space-y-4 rounded-2xl border border-charcoal/10 bg-white p-5 shadow-card"
      >
        <div>
          <label className="text-sm font-medium">Business name *</label>
          <input
            name="business_name"
            required
            placeholder="e.g. Alpha Catering"
            className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
          />
        </div>

        <div>
          <label className="text-sm font-medium">Business type *</label>
          <select
            name="business_type"
            required
            className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm"
          >
            {BUSINESS_TYPES.map((b) => (
              <option key={b.value} value={b.value}>
                {b.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-sm font-medium">Owner / contact person *</label>
          <input
            name="full_name"
            required
            className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium">City</label>
            <input
              name="city"
              placeholder="e.g. Dhaka"
              className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
            />
          </div>
          <div>
            <label className="text-sm font-medium">District</label>
            <input
              name="district"
              placeholder="e.g. Dhaka"
              className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium">Phone *</label>
          <input
            name="phone"
            required
            placeholder="01XXXXXXXXX"
            className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
          />
        </div>

        <div>
          <label className="text-sm font-medium">Business email *</label>
          <input
            name="email"
            type="email"
            required
            className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
          />
        </div>

        <div>
          <label className="text-sm font-medium">Password *</label>
          <input
            name="password"
            type="password"
            required
            minLength={6}
            className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm"
          />
          <p className="mt-1 text-xs text-muted">Minimum 6 characters</p>
        </div>

        <button
          type="submit"
          className="w-full rounded-xl bg-forest px-4 py-3 text-sm font-medium text-white hover:bg-forest-deep"
        >
          Create Vendor Account
        </button>

        <p className="text-center text-xs text-muted">
          Not a business?{" "}
          <Link href="/register" className="text-emerald-700 underline">
            Register as a customer
          </Link>
        </p>
      </form>
    </div>
  );
}