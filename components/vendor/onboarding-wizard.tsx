"use client";

import { useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { saveVendorOnboardingStepAction, type OnboardingResult } from "@/lib/actions/onboarding";
import { VENDOR_BUSINESS_TYPES, SERVICE_CATEGORIES, type VendorBusinessType } from "@/lib/vendor-categories";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";

type ExistingVendor = {
  id: string;
  business_name: string;
  business_type: string;
  tagline: string | null;
  description: string | null;
  phone: string | null;
  email: string | null;
  city: string;
  district: string;
  years_experience: number | null;
  category_details: Record<string, string> | null;
  service_categories: string[] | null;
  portfolio_urls: string[] | null;
  status: string;
  onboarding_step: number;
};

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Saving..." : label}
    </Button>
  );
}

export function OnboardingWizard({ vendor }: { vendor: ExistingVendor }) {
  const [state, formAction] = useFormState<OnboardingResult, FormData>(saveVendorOnboardingStepAction, null);
  const [step, setStep] = useState<number>(Math.min(Math.max(vendor.onboarding_step || 1, 1), 5));
  const [businessType, setBusinessType] = useState<VendorBusinessType>(
    (vendor.business_type as VendorBusinessType) || "catering_company"
  );
  const [categoryDetails, setCategoryDetails] = useState<Record<string, string>>(vendor.category_details ?? {});
  const [selectedServices, setSelectedServices] = useState<string[]>(vendor.service_categories ?? []);

  const currentTypeConfig = VENDOR_BUSINESS_TYPES.find((t) => t.id === businessType) ?? VENDOR_BUSINESS_TYPES[1]!;

  const toggleService = (name: string) => {
    setSelectedServices((prev) =>
      prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name]
    );
  };

  return (
    <div className="mt-8">
      {/* Stepper */}
      <div className="mb-6 flex flex-wrap items-center gap-2 text-xs">
        {[
          { n: 1, label: "Business Type" },
          { n: 2, label: "Business Info" },
          { n: 3, label: "Services & Areas" },
          { n: 4, label: "Portfolio & Verification" },
          { n: 5, label: "Review & Submit" },
        ].map((s) => (
          <button
            key={s.n}
            type="button"
            onClick={() => setStep(s.n)}
            className={`rounded-full px-3 py-1.5 font-medium transition ${
              step === s.n ? "bg-forest text-white" : "bg-white text-muted border border-charcoal/15"
            }`}
          >
            {s.n}. {s.label}
          </button>
        ))}
      </div>

      {state?.error && (
        <div className="mb-4 rounded-xl bg-terracotta-soft px-4 py-2 text-sm text-terracotta">{state.error}</div>
      )}
      {state?.success && (
        <div className="mb-4 rounded-xl bg-forest-soft px-4 py-2 text-sm text-forest">
          Progress saved successfully.
        </div>
      )}

      <form action={formAction} className="space-y-6 rounded-2xl border border-charcoal/10 bg-white p-6 shadow-card">
        <input type="hidden" name="vendor_id" value={vendor.id} />
        <input type="hidden" name="step" value={String(step)} />
        <input type="hidden" name="business_type" value={businessType} />
        <input type="hidden" name="category_details_json" value={JSON.stringify(categoryDetails)} />

        {/* Step 1: Business Type */}
        {step === 1 && (
          <div>
            <h2 className="text-xl font-semibold text-forest-deep">What type of business do you run?</h2>
            <p className="mt-1 text-sm text-muted">Choose the category that best describes your business. We&apos;ll customize your registration accordingly.</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {VENDOR_BUSINESS_TYPES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setBusinessType(t.id)}
                  className={`rounded-2xl border p-4 text-left transition ${
                    businessType === t.id
                      ? "border-forest bg-forest-soft"
                      : "border-charcoal/15 bg-white hover:border-forest/40"
                  }`}
                >
                  <p className="font-medium text-forest-deep">{t.label}</p>
                  <p className="mt-1 text-xs text-muted">{t.description}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Business Info */}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-forest-deep">Business Information â€” {currentTypeConfig.label}</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="text-sm font-medium">Business / Display Name *</label>
                <Input name="business_name" defaultValue={vendor.business_name} required />
              </div>
              <div>
                <label className="text-sm font-medium">Contact Number</label>
                <Input name="phone" defaultValue={vendor.phone ?? ""} placeholder="+8801XXXXXXXXX" />
              </div>
              <div>
                <label className="text-sm font-medium">Email</label>
                <Input name="email" type="email" defaultValue={vendor.email ?? ""} />
              </div>
              <div>
                <label className="text-sm font-medium">Years of Experience</label>
                <Input name="years_experience" type="number" min={0} defaultValue={vendor.years_experience ?? ""} />
              </div>
              <div>
                <label className="text-sm font-medium">City *</label>
                <Input name="city" defaultValue={vendor.city} required />
              </div>
              <div>
                <label className="text-sm font-medium">District *</label>
                <Input name="district" defaultValue={vendor.district} required />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium">Short Tagline</label>
              <Input name="tagline" defaultValue={vendor.tagline ?? ""} placeholder="One-line summary shown on listing cards" />
            </div>

            <div>
              <label className="text-sm font-medium">Business Description</label>
              <Textarea name="description" defaultValue={vendor.description ?? ""} placeholder="Describe your menu, experience, and event specialties." />
            </div>

            {/* Dynamic fields per selected business type */}
            <div className="border-t border-charcoal/10 pt-4">
              <p className="text-sm font-medium text-forest-deep">Category-specific details ({currentTypeConfig.label})</p>
              <div className="mt-3 grid gap-4 md:grid-cols-2">
                {currentTypeConfig.extraFields.map((f) => (
                  <div key={f.key}>
                    <label className="text-sm font-medium">{f.label}</label>
                    <Input
                      type={f.type === "number" ? "number" : "text"}
                      value={categoryDetails[f.key] ?? ""}
                      placeholder={f.placeholder}
                      onChange={(e) =>
                        setCategoryDetails((prev) => ({ ...prev, [f.key]: e.target.value }))
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Services & Areas */}
        {step === 3 && (
          <div className="space-y-5">
            <h2 className="text-xl font-semibold text-forest-deep">Services & Service Areas</h2>
            <div>
              <label className="text-sm font-medium">Service Categories (select all that apply)</label>
              <div className="mt-3 flex flex-wrap gap-2">
                {SERVICE_CATEGORIES.map((cat) => {
                  const active = selectedServices.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleService(cat)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                        active
                          ? "border-forest bg-forest text-white"
                          : "border-charcoal/15 bg-white text-charcoal hover:border-forest/40"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
              {selectedServices.map((s) => (
                <input key={s} type="hidden" name="service_categories" value={s} />
              ))}
            </div>

            <div>
              <label className="text-sm font-medium">Service Areas (one per line or comma separated)</label>
              <Textarea
                name="service_areas"
                placeholder="Gulshan&#10;Banani&#10;Dhanmondi"
                className="mt-1"
              />
              <p className="mt-1 text-xs text-muted">
                For home-based businesses, exact residential addresses are never shown publicly.
              </p>
            </div>
          </div>
        )}

        {/* Step 4: Portfolio & Verification */}
        {step === 4 && (
          <div className="space-y-5">
            <h2 className="text-xl font-semibold text-forest-deep">Portfolio & Verification</h2>
            <div>
              <label className="text-sm font-medium">Portfolio Image URLs (one per line, optional)</label>
              <Textarea
                name="portfolio_urls_text"
                defaultValue={(vendor.portfolio_urls ?? []).join("\n")}
                placeholder="https://..."
              />
              <p className="mt-1 text-xs text-muted">Photos of food, buffet setups, kitchens or venue help build customer trust.</p>
            </div>
            <div className="rounded-xl bg-forest-soft p-4 text-sm text-forest">
              <p className="font-medium">Why verification matters</p>
              <p className="mt-1 text-xs">
                Approved vendors receive a Verified badge and appear publicly in Find Caterers. You can update information anytime if the admin team requests changes.
              </p>
            </div>
          </div>
        )}

        {/* Step 5: Review & Submit */}
        {step === 5 && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-forest-deep">Review & Submit Application</h2>
            <dl className="grid gap-2 rounded-xl border border-charcoal/10 bg-cream/40 p-4 text-sm md:grid-cols-2">
              <div><dt className="text-muted">Business Name</dt><dd className="font-medium">{vendor.business_name}</dd></div>
              <div><dt className="text-muted">Business Type</dt><dd className="font-medium">{currentTypeConfig.label}</dd></div>
              <div><dt className="text-muted">Location</dt><dd className="font-medium">{vendor.city}, {vendor.district}</dd></div>
              <div><dt className="text-muted">Services Selected</dt><dd className="font-medium">{selectedServices.length} categories</dd></div>
            </dl>
            <p className="text-xs text-muted">
              After submission, your status becomes <strong>Under Review</strong>. An administrator will review your profile. You can still sign in to check status or update details if Action Required.
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-charcoal/10 pt-5">
          <div className="flex gap-2">
            {step > 1 && (
              <Button type="button" variant="secondary" onClick={() => setStep((s) => s - 1)}>
                Back
              </Button>
            )}
            {step < 5 && (
              <Button type="submit" name="submit_now" value="0" onClick={() => setStep((s) => Math.min(5, s + 1))}>
                Save & Continue
              </Button>
            )}
          </div>
          {step === 5 && (
            <Button type="submit" name="submit_now" value="1">
              Submit Vendor Application
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
