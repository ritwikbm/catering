import * as React from "react";
import { cn } from "@/lib/utils";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "flex h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/30",
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = "Select";
