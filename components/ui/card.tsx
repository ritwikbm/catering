
import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[#EEE7DE] bg-white p-5",
        "shadow-[0_2px_12px_rgba(38,58,48,0.035)]",
        "transition-all duration-200",
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardTitle({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <h3
      className={cn(
        "text-base font-semibold leading-snug tracking-[-0.02em] text-[#263A30]",
        className
      )}
    >
      {children}
    </h3>
  );
}

export function CardText({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <p className={cn("mt-1.5 text-sm leading-6 text-[#77746E]", className)}>
      {children}
    </p>
  );
}
