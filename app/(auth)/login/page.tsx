"use client";

import { useFormState, useFormStatus } from "react-dom";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { loginAction, type ActionResult } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function ConfirmationNotice() {
  const params = useSearchParams();
  if (params.get("check_email") !== "1") return null;
  return (
    <p role="status" className="mt-4 text-sm text-forest">
      Check your email and follow the confirmation link before signing in.
    </p>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? "Signing in…" : "Sign in"}
    </Button>
  );
}

export default function LoginPage() {
  const [state, formAction] = useFormState<ActionResult, FormData>(loginAction, null);
  const errors = state && "error" in state ? state.error : {};

  return (
    <div className="mx-auto flex min-h-[calc(100svh-5rem)] w-full max-w-md flex-col justify-center px-4 py-8 sm:py-16">
      <h1 className="text-2xl font-semibold text-forest-deep">Welcome back</h1>
      <p className="mt-1 text-sm text-muted">Sign in to manage your bookings and enquiries.</p>

      <Suspense fallback={null}><ConfirmationNotice /></Suspense>
      <form action={formAction} className="mt-6 space-y-4 sm:mt-8">
        {errors._form && (
          <p className="rounded-xl bg-terracotta-soft px-4 py-2 text-sm text-terracotta">
            {errors._form[0]}
          </p>
        )}
        <div>
          <label htmlFor="email" className="text-sm font-medium">Email</label>
          <Input id="email" name="email" type="email" required autoComplete="email" className="min-h-11" />
          {errors.email && <p className="mt-1 text-xs text-terracotta">{errors.email[0]}</p>}
        </div>
        <div>
          <label htmlFor="password" className="text-sm font-medium">Password</label>
          <Input id="password" name="password" type="password" required autoComplete="current-password" className="min-h-11" />
          {errors.password && <p className="mt-1 text-xs text-terracotta">{errors.password[0]}</p>}
        </div>
        <SubmitButton />
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        New to CaterHub?{" "}
        <Link href="/register" className="font-medium text-forest hover:underline">Create an account</Link>
      </p>
    </div>
  );
}
