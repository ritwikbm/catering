"use client";

import { useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { submitQuotationAction, type ActionResult } from "@/lib/actions/quotation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type LineItem = {
  description: string;
  quantity: string;
  unit_price: string;
  per_person: boolean;
};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending}>
      {pending ? "Sending Quotation..." : "Send Quotation"}
    </Button>
  );
}

export function QuotationBuilder({
  quotationRequestId,
  vendorId,
  defaultTotal,
  defaultValidity,
}: {
  quotationRequestId: string;
  vendorId: string;
  defaultTotal?: number;
  defaultValidity?: string;
}) {
  const [state, formAction] = useFormState<ActionResult, FormData>(submitQuotationAction, null);
  const errors = state && "error" in state ? state.error : {};

  const [items, setItems] = useState<LineItem[]>([
    { description: "Catering package", quantity: "1", unit_price: String(defaultTotal ?? 0), per_person: false },
  ]);
  const [subtotal, setSubtotal] = useState(String(defaultTotal ?? 0));
  const [serviceCharge, setServiceCharge] = useState("0");
  const [deliveryCharge, setDeliveryCharge] = useState("0");
  const [discount, setDiscount] = useState("0");
  const [tax, setTax] = useState("0");

  const total =
    (Number(subtotal) || 0) +
    (Number(serviceCharge) || 0) +
    (Number(deliveryCharge) || 0) +
    (Number(tax) || 0) -
    (Number(discount) || 0);

  const updateItem = (idx: number, patch: Partial<LineItem>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  return (
    <form action={formAction} className="mt-6 space-y-6 rounded-2xl border border-charcoal/10 bg-white p-6 shadow-card">
      <input type="hidden" name="quotation_request_id" value={quotationRequestId} />
      <input type="hidden" name="vendor_id" value={vendorId} />
      <input type="hidden" name="items_json" value={JSON.stringify(items.map((it) => ({
        description: it.description,
        quantity: Number(it.quantity) || 0,
        unit_price: Number(it.unit_price) || 0,
        per_person: it.per_person,
      })))} />

      {errors._form && (
        <p className="rounded-xl bg-terracotta-soft px-4 py-2 text-sm text-terracotta">{errors._form[0]}</p>
      )}
      {state && "success" in state && state.success && (
        <p className="rounded-xl bg-forest-soft px-4 py-2 text-sm text-forest">Quotation saved and sent to customer!</p>
      )}

      <div>
        <label className="text-sm font-medium">Line Items</label>
        <div className="mt-2 space-y-2">
          {items.map((it, idx) => (
            <div key={idx} className="grid gap-2 rounded-xl border border-charcoal/15 p-3 sm:grid-cols-12">
              <input
                className="h-10 rounded-lg border border-charcoal/15 px-3 text-sm sm:col-span-5"
                placeholder="Item description"
                value={it.description}
                onChange={(e) => updateItem(idx, { description: e.target.value })}
                required
              />
              <input
                className="h-10 rounded-lg border border-charcoal/15 px-3 text-sm sm:col-span-2"
                type="number"
                min={0}
                placeholder="Qty"
                value={it.quantity}
                onChange={(e) => updateItem(idx, { quantity: e.target.value })}
              />
              <input
                className="h-10 rounded-lg border border-charcoal/15 px-3 text-sm sm:col-span-3"
                type="number"
                min={0}
                placeholder="Unit price"
                value={it.unit_price}
                onChange={(e) => updateItem(idx, { unit_price: e.target.value })}
              />
              <button
                type="button"
                onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                className="text-xs text-terracotta sm:col-span-2"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setItems((prev) => [...prev, { description: "", quantity: "1", unit_price: "0", per_person: false }])}
          className="mt-2 text-sm font-medium text-forest hover:underline"
        >
          + Add item
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <label className="text-sm font-medium">Subtotal (BDT)</label>
          <Input name="subtotal" type="number" min={0} value={subtotal} onChange={(e) => setSubtotal(e.target.value)} />
        </div>
        <div>
          <label className="text-sm font-medium">Service charge</label>
          <Input name="service_charge" type="number" min={0} value={serviceCharge} onChange={(e) => setServiceCharge(e.target.value)} />
        </div>
        <div>
          <label className="text-sm font-medium">Delivery charge</label>
          <Input name="delivery_charge" type="number" min={0} value={deliveryCharge} onChange={(e) => setDeliveryCharge(e.target.value)} />
        </div>
        <div>
          <label className="text-sm font-medium">Discount</label>
          <Input name="discount" type="number" min={0} value={discount} onChange={(e) => setDiscount(e.target.value)} />
        </div>
        <div>
          <label className="text-sm font-medium">Tax</label>
          <Input name="tax" type="number" min={0} value={tax} onChange={(e) => setTax(e.target.value)} />
        </div>
        <div>
          <label className="text-sm font-medium">Total (BDT) *</label>
          <Input name="total_amount" type="number" min={0} value={total.toFixed(2)} readOnly className="bg-forest-soft font-semibold" />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="text-sm font-medium">Valid until</label>
          <Input name="valid_until" type="date" defaultValue={defaultValidity} />
        </div>
        <div>
          <label className="text-sm font-medium">Payment terms</label>
          <Input name="payment_terms" placeholder="e.g. 50% advance, 50% on delivery" />
        </div>
      </div>

      <div>
        <label className="text-sm font-medium">Special conditions</label>
        <textarea name="special_conditions" rows={2} className="mt-1 w-full rounded-xl border border-charcoal/15 p-3 text-sm" />
      </div>

      <div>
        <label className="text-sm font-medium">Internal notes (optional)</label>
        <Input name="notes" placeholder="Version notes" />
      </div>

      <SubmitButton />
    </form>
  );
}
