"use client";
import { useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import Link from "next/link";
import { Building2, User, Store } from "lucide-react";
import { registerCustomerAction, type RegisterResult } from "@/lib/actions/customer-register";

function SubmitBtn() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="min-h-11 w-full rounded-xl bg-forest px-4 py-3 text-sm font-medium text-white disabled:opacity-60">
      {pending ? "Creating account..." : "Create Account"}
    </button>
  );
}

export default function RegisterPage() {
  const [type, setType] = useState<"individual" | "organization">("individual");
  const [state, formAction] = useFormState<RegisterResult, FormData>(registerCustomerAction, null);
  const errors = state && "error" in state ? state.error : {};

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <h1 className="text-2xl font-semibold text-forest-deep">Create your account</h1>
      <p className="mt-1 text-sm text-muted">Join CaterHub BD to find catering offers for your events.</p>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <button type="button" onClick={() => setType("individual")}
          className={`min-h-[112px] rounded-2xl border p-3 text-left text-sm transition-colors sm:p-4 ${type === "individual" ? "border-forest bg-forest-soft" : "border-charcoal/15 bg-white"}`}>
          <User className="h-4 w-4 text-forest" />
          <p className="mt-2 font-semibold text-forest-deep">Individual</p>
          <p className="text-xs text-muted">Personal account</p>
        </button>
        <button type="button" onClick={() => setType("organization")}
          className={`min-h-[112px] rounded-2xl border p-3 text-left text-sm transition-colors sm:p-4 ${type === "organization" ? "border-forest bg-forest-soft" : "border-charcoal/15 bg-white"}`}>
          <Building2 className="h-4 w-4 text-forest" />
          <p className="mt-2 font-semibold text-forest-deep">Organization</p>
          <p className="text-xs text-muted">Company, NGO, university</p>
        </button>
      </div>

      <Link href="/vendor/register" className="mt-3 flex min-h-12 items-center gap-2 rounded-2xl border border-charcoal/15 bg-white p-3 text-sm hover:border-forest/40">
        <Store className="h-4 w-4 text-forest" />
        <span><strong>I am a Caterer / Business</strong> — register as a vendor</span>
      </Link>

      <form action={formAction} className="mt-5 space-y-4 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card sm:p-5">
        <input type="hidden" name="customer_type" value={type} />

        {errors._form && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{errors._form[0]}</div>
        )}

        {type === "individual" ? (
          <div>
            <label className="text-sm font-medium">Full name *</label>
            <input name="full_name" required className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
          </div>
        ) : (
          <>
            <div>
              <label className="text-sm font-medium">Organization name *</label>
              <input name="org_name" required className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
            </div>
            <div>
              <label className="text-sm font-medium">Organization type *</label>
              <select name="org_type" required className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm">
                <option value="">Select type</option>
                <option value="corporate">Corporate Company</option>
                <option value="university">University / Institution</option>
                <option value="ngo">NGO / Non-profit</option>
                <option value="government">Government / Public Institution</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium">Contact person *</label>
              <input name="contact_person" required className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
            </div>
          </>
        )}

        <div>
          <label className="text-sm font-medium">{type === "organization" ? "Official email *" : "Email *"}</label>
          <input name="email" type="email" required className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
        </div>

        <div>
          <label className="text-sm font-medium">Phone *</label>
          <input name="phone" required placeholder="01XXXXXXXXX" className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
        </div>

        <div>
          <label className="text-sm font-medium">Password *</label>
          <input name="password" type="password" required minLength={6} className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 px-3 text-sm" />
          <p className="mt-1 text-xs text-muted">Minimum 6 characters</p>
        </div>

        <SubmitBtn />

        <p className="text-center text-xs text-muted">
          Already have an account? <Link href="/login" className="text-emerald-700 underline">Sign in</Link>
        </p>
      </form>
    </div>
  );
}