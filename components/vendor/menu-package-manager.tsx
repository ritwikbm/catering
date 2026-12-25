"use client";

import { useFormState, useFormStatus } from "react-dom";
import { createMenuItemAction, createPackageAction, type ActionResult } from "@/lib/actions/vendor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";

function SubmitBtn({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <Button type="submit" disabled={pending}>{pending ? "Saving..." : label}</Button>;
}

export function MenuPackageManager({
  vendorId,
  categories,
}: {
  vendorId: string;
  categories: { id: string; name: string }[];
}) {
  const [menuState, menuAction] = useFormState<ActionResult, FormData>(createMenuItemAction, null);
  const [pkgState, pkgAction] = useFormState<ActionResult, FormData>(createPackageAction, null);

  const menuErrors = menuState && "error" in menuState ? menuState.error : {};
  const pkgErrors = pkgState && "error" in pkgState ? pkgState.error : {};

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-2">
      {/* Add Menu Item */}
      <form action={menuAction} className="space-y-4 rounded-2xl border border-charcoal/10 bg-white p-6 shadow-card">
        <h2 className="text-lg font-semibold text-forest-deep">Add Menu Item</h2>
        <input type="hidden" name="vendor_id" value={vendorId} />

        {menuErrors._form && <p className="text-sm text-terracotta">{menuErrors._form[0]}</p>}
        {menuState && "success" in menuState && menuState.success && (
          <p className="text-sm text-forest">Menu item added!</p>
        )}

        <div>
          <label className="text-sm font-medium">Item Name *</label>
          <Input name="name" required placeholder="e.g. Mutton Kacchi Biryani" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium">Category</label>
            <Select name="category_id">
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium">Price (BDT) *</label>
            <Input name="price" type="number" min={0} required />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium">Serving Size</label>
            <Input name="serving_size" placeholder="e.g. 1 plate" />
          </div>
          <div>
            <label className="text-sm font-medium">Min Quantity</label>
            <Input name="min_quantity" type="number" min={1} defaultValue={1} />
          </div>
        </div>
        <div>
          <label className="text-sm font-medium">Dietary Tags (comma separated)</label>
          <Input name="dietary_tags" placeholder="halal, vegetarian" />
        </div>
        <div>
          <label className="text-sm font-medium">Description</label>
          <Textarea name="description" placeholder="Short description" />
        </div>
        <SubmitBtn label="Add Menu Item" />
      </form>

      {/* Add Package */}
      <form action={pkgAction} className="space-y-4 rounded-2xl border border-charcoal/10 bg-white p-6 shadow-card">
        <h2 className="text-lg font-semibold text-forest-deep">Create Catering Package</h2>
        <input type="hidden" name="vendor_id" value={vendorId} />

        {pkgErrors._form && <p className="text-sm text-terracotta">{pkgErrors._form[0]}</p>}
        {pkgState && "success" in pkgState && pkgState.success && (
          <p className="text-sm text-forest">Package created!</p>
        )}

        <div>
          <label className="text-sm font-medium">Package Name *</label>
          <Input name="name" required placeholder="e.g. Wedding Premium Package" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium">Pricing Model *</label>
            <Select name="pricing_model">
              <option value="per_person">Per Person</option>
              <option value="fixed">Fixed Package</option>
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium">Price (BDT) *</label>
            <Input name="price" type="number" min={0} required />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium">Min Guests *</label>
            <Input name="min_guests" type="number" min={1} defaultValue={20} required />
          </div>
          <div>
            <label className="text-sm font-medium">Max Guests</label>
            <Input name="max_guests" type="number" min={1} placeholder="Optional" />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium">Service Type</label>
            <Input name="service_type" placeholder="Buffet / Delivery / Full Service" />
          </div>
          <div>
            <label className="text-sm font-medium">Delivery Charge (BDT)</label>
            <Input name="delivery_charge" type="number" min={0} defaultValue={0} />
          </div>
        </div>
        <div>
          <label className="text-sm font-medium">Included Dishes (comma separated)</label>
          <Input name="includes" placeholder="Kacchi, Roast, Borhani, Dessert" />
        </div>
        <div>
          <label className="text-sm font-medium">Description</label>
          <Textarea name="description" placeholder="Package details" />
        </div>
        <SubmitBtn label="Create Package" />
      </form>
    </div>
  );
}
