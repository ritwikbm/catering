"use client";

import { useFormState, useFormStatus } from "react-dom";
import { useState } from "react";
import Link from "next/link";
import { registerAction, type ActionResult } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? "Creating account..." : "Create account"}
    </Button>
  );
}

export default function RegisterPage() {
  const [state, formAction] = useFormState<ActionResult, FormData>(registerAction, null);
  const [accountType, setAccountType] = useState<"customer" | "vendor">("customer");
  const errors = state && "error" in state ? state.error : {};

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14">
      <h1 className="text-2xl font-semibold text-forest-deep">Create your account</h1>
      <p className="mt-1 text-sm text-muted">Join CaterHub BD as a customer or catering partner.</p>

      <div className="mt-6 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setAccountType("customer")}
          className={`rounded-xl border px-3 py-2 text-sm font-medium transition ${
            accountType === "customer"
              ? "border-forest bg-forest text-white"
              : "border-charcoal/15 bg-white text-charcoal"
          }`}
        >
          I need catering
        </button>
        <button
          type="button"
          onClick={() => setAccountType("vendor")}
          className={`rounded-xl border px-3 py-2 text-sm font-medium transition ${
            accountType === "vendor"
              ? "border-forest bg-forest text-white"
              : "border-charcoal/15 bg-white text-charcoal"
          }`}
        >
          I am a caterer
        </button>
      </div>

      {accountType === "vendor" && (
        <p className="mt-3 rounded-xl bg-forest-soft px-3 py-2 text-xs text-forest">
          After creating your account, you&apos;ll go through multi-step vendor onboarding (business type, dynamic info, services, portfolio & verification).
        </p>
      )}

      <form action={formAction} className="mt-6 space-y-4">
        <input type="hidden" name="accountType" value={accountType === "vendor" ? "vendor" : "customer"} />

        {errors._form && (
          <p className="rounded-xl bg-terracotta-soft px-4 py-2 text-sm text-terracotta">{errors._form[0]}</p>
        )}

        <div>
          <label htmlFor="fullName" className="text-sm font-medium">Full name</label>
          <Input id="fullName" name="fullName" required />
          {errors.fullName && <p className="mt-1 text-xs text-terracotta">{errors.fullName[0]}</p>}
        </div>

        {accountType === "vendor" && (
          <div>
            <label htmlFor="businessName" className="text-sm font-medium">Business / Display name</label>
            <Input id="businessName" name="businessName" required placeholder="e.g. Dhaka Royal Catering" />
            {errors.businessName && <p className="mt-1 text-xs text-terracotta">{errors.businessName[0]}</p>}
          </div>
        )}

        <div>
          <label htmlFor="email" className="text-sm font-medium">Email</label>
          <Input id="email" name="email" type="email" required autoComplete="email" />
          {errors.email && <p className="mt-1 text-xs text-terracotta">{errors.email[0]}</p>}
        </div>

        <div>
          <label htmlFor="phone" className="text-sm font-medium">Phone</label>
          <Input id="phone" name="phone" placeholder="+8801XXXXXXXXX" required />
          {errors.phone && <p className="mt-1 text-xs text-terracotta">{errors.phone[0]}</p>}
        </div>

        <div>
          <label htmlFor="password" className="text-sm font-medium">Password</label>
          <Input id="password" name="password" type="password" required autoComplete="new-password" />
          {errors.password && <p className="mt-1 text-xs text-terracotta">{errors.password[0]}</p>}
        </div>

        <SubmitButton />
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-forest hover:underline">Sign in</Link>
      </p>
    </div>
  );
}
