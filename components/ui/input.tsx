import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "flex h-11 w-full rounded-xl border border-charcoal/15 bg-white px-4 text-sm",
      "placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/30",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";
