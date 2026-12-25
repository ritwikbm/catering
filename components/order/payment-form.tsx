"use client";

import { useFormState, useFormStatus } from "react-dom";
import { submitPaymentProofAction, type ActionResult } from "@/lib/actions/order";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? "Submitting..." : "Submit Payment Reference"}
    </Button>
  );
}

export function PaymentProofForm({ orderId, amount }: { orderId: string; amount: number }) {
  const [state, formAction] = useFormState<ActionResult, FormData>(submitPaymentProofAction, null);
  const errors = state && "error" in state ? state.error : {};

  return (
    <form action={formAction} className="space-y-4 rounded-2xl border border-charcoal/10 bg-white p-6 shadow-card">
      <input type="hidden" name="order_id" value={orderId} />
      <h3 className="font-semibold text-forest-deep">Submit Manual Payment Proof</h3>
      <p className="text-sm text-muted">
        Send à§³{amount.toLocaleString()} via bKash / Nagad / Bank / Cash, then enter the transaction reference below. An admin will verify and confirm your order.
      </p>

      {errors._form && (
        <p className="rounded-xl bg-terracotta-soft px-4 py-2 text-sm text-terracotta">{errors._form[0]}</p>
      )}
      {state && "success" in state && state.success && (
        <p className="rounded-xl bg-forest-soft px-4 py-2 text-sm text-forest">Payment reference submitted! Waiting for admin confirmation.</p>
      )}

      <div>
        <label className="text-sm font-medium">Payment method</label>
        <select name="method" className="mt-1 h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm">
          <option value="bkash">bKash</option>
          <option value="nagad">Nagad</option>
          <option value="bank_transfer">Bank Transfer</option>
          <option value="cash">Cash</option>
          <option value="manual">Other / Manual</option>
        </select>
      </div>

      <div>
        <label className="text-sm font-medium">Transaction / Reference ID</label>
        <Input name="provider_ref" placeholder="e.g. bKash TrxID or Bank ref" required />
        {errors.provider_ref && <p className="mt-1 text-xs text-terracotta">{errors.provider_ref[0]}</p>}
      </div>

      <SubmitButton />
    </form>
  );
}
