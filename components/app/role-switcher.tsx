"use client";

import { switchRoleModeAction } from "@/lib/actions/role-switch";

export function RoleSwitcher({ activeMode, canAdmin }: { activeMode: string; canAdmin: boolean }) {
  if (!canAdmin) return null;
  return (
    <form action={switchRoleModeAction} className="flex items-center gap-1 rounded-xl border border-charcoal/15 bg-white p-1">
      <select name="mode" defaultValue={activeMode} className="h-8 rounded-lg bg-transparent px-2 text-xs outline-none">
        <option value="admin">Admin</option>
        <option value="vendor">Vendor Preview</option>
        <option value="customer">Customer Preview</option>
      </select>
      <button type="submit" className="h-8 rounded-lg bg-forest px-2.5 text-xs font-medium text-white">Switch</button>
    </form>
  );
}