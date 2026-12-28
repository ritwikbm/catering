
import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2 whitespace-nowrap",
    "rounded-xl text-sm font-semibold",
    "transition-all duration-200 ease-out",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40 focus-visible:ring-offset-2",
    "disabled:pointer-events-none disabled:opacity-45 disabled:shadow-none",
    "active:scale-[0.98]",
  ].join(" "),
  {
    variants: {
      variant: {
        primary:
          "bg-forest text-white shadow-sm hover:-translate-y-0.5 hover:bg-forest-deep hover:shadow-md",
        secondary:
          "border border-forest/15 bg-white text-forest shadow-sm hover:-translate-y-0.5 hover:border-forest/30 hover:bg-forest-soft hover:shadow-sm",
        accent:
          "bg-terracotta text-white shadow-sm hover:-translate-y-0.5 hover:brightness-95 hover:shadow-md",
        ghost:
          "text-charcoal hover:bg-forest-soft hover:text-forest",
      },
      size: {
        sm: "h-9 rounded-lg px-3 text-xs",
        md: "h-11 px-5",
        lg: "h-12 rounded-xl px-6 text-base",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
);

Button.displayName = "Button";
