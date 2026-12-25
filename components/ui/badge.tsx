import * as React from "react";
import { cn } from "@/lib/utils";

export function Badge({
  children,
  variant = "default",
  className,
}: {
  children: React.ReactNode;
  variant?: "default" | "success" | "warning" | "danger" | "outline";
  className?: string;
}) {
  const styles: Record<string, string> = {
    default: "bg-forest-soft text-forest",
    success: "bg-forest text-white",
    warning: "bg-amber-100 text-amber-800",
    danger: "bg-terracotta-soft text-terracotta",
    outline: "border border-charcoal/15 bg-white text-muted",
  };
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium", styles[variant], className)}>
      {children}
    </span>
  );
}
