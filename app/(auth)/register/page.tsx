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
      {pending ? "Creating account…" : "Create account"}
    </Button>
  );
}

export default function RegisterPage() {
  const [state, formAction] = useFormState<ActionResult, FormData>(registerAction, null);
  const [accountType, setAccountType] = useState<"customer" | "corporate" | "vendor">("customer");
  const errors = state && "error" in state ? state.error : {};

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-16">
      <h1 className="text-2xl font-semibold text-forest-deep">Create your account</h1>
      <p className="mt-1 text-sm text-muted">Choose how you want to use CaterHub BD.</p>

      <div className="mt-6 grid grid-cols-3 gap-2">
        {([
          ["customer", "Customer"],
          ["corporate", "Corporate"],
          ["vendor", "Caterer"],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setAccountType(value)}
            className={`rounded-xl border px-3 py-2 text-sm font-medium transition ${
              accountType === value
                ? "border-forest bg-forest text-white"
                : "border-charcoal/15 bg-white text-charcoal hover:border-forest/40"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <form action={formAction} className="mt-6 space-y-4">
        <input type="hidden" name="accountType" value={accountType} />

        {errors._form && (
          <p className="rounded-xl bg-terracotta-soft px-4 py-2 text-sm text-terracotta">
            {errors._form[0]}
          </p>
        )}

        <div>
          <label htmlFor="fullName" className="text-sm font-medium">Full name</label>
          <Input id="fullName" name="fullName" required />
          {errors.fullName && <p className="mt-1 text-xs text-terracotta">{errors.fullName[0]}</p>}
        </div>

        {accountType === "corporate" && (
          <div>
            <label htmlFor="companyName" className="text-sm font-medium">Company name</label>
            <Input id="companyName" name="companyName" required />
            {errors.companyName && <p className="mt-1 text-xs text-terracotta">{errors.companyName[0]}</p>}
          </div>
        )}

        {accountType === "vendor" && (
          <div>
            <label htmlFor="businessName" className="text-sm font-medium">Business name</label>
            <Input id="businessName" name="businessName" required />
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
