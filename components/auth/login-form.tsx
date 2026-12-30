"use client";

import { useFormState, useFormStatus } from "react-dom";
import { loginAction, type ActionResult } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? "Signing in…" : "Sign in"}
    </Button>
  );
}

export default function LoginForm({
  nextPath,
  showCheckEmail,
  isVendor,
  confirmationError,
}: {
  nextPath: string;
  showCheckEmail: boolean;
  isVendor: boolean;
  confirmationError: boolean;
}) {
  const [state, formAction] = useFormState<ActionResult, FormData>(
    loginAction,
    null
  );

  const errors = state && "error" in state ? state.error : {};

  return (
    <form action={formAction} className="mt-8 space-y-4">
      <input type="hidden" name="next" value={nextPath} />

      {showCheckEmail && (
        <div className="rounded-xl border border-forest/20 bg-forest-soft px-4 py-3 text-sm text-forest-deep">
          <p className="font-semibold">Check your email</p>
          <p className="mt-1">
            {isVendor
              ? "Your vendor account registration has been submitted. Confirm your email, then sign in to continue vendor onboarding."
              : "Confirm your email address, then sign in to continue."}
          </p>
        </div>
      )}

      {confirmationError && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Email confirmation could not be completed. Please try again or
          request a new confirmation email.
        </p>
      )}

      {errors._form && (
        <p className="rounded-xl bg-terracotta-soft px-4 py-2 text-sm text-terracotta">
          {errors._form[0]}
        </p>
      )}

      <div>
        <label htmlFor="email" className="text-sm font-medium">
          Email
        </label>
        <Input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
        />
        {errors.email && (
          <p className="mt-1 text-xs text-terracotta">
            {errors.email[0]}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="password" className="text-sm font-medium">
          Password
        </label>
        <Input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
        />
        {errors.password && (
          <p className="mt-1 text-xs text-terracotta">
            {errors.password[0]}
          </p>
        )}
      </div>

      <SubmitButton />
    </form>
  );
}