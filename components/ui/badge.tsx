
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
    default: "bg-[#EDF3ED] text-[#41694B]",
    success: "bg-[#E7F2E8] text-[#32613C]",
    warning: "bg-[#FFF3DF] text-[#986522]",
    danger: "bg-[#FBEAEA] text-[#AD4848]",
    outline: "border border-[#E8E1D8] bg-white text-[#77746E]",
  };

  return (
    <span
      className={cn(
        "inline-flex min-h-6 items-center justify-center gap-1.5",
        "rounded-full px-3 py-1",
        "text-[11px] font-semibold leading-none tracking-[0.01em]",
        "whitespace-nowrap",
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
