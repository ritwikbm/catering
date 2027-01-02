import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function BackLink({ href, label, className = "" }: { href: string; label: string; className?: string }) {
  return (
    <Link href={href} aria-label={label} title={label} prefetch={false}
      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 ${className}`}>
      <ArrowLeft aria-hidden="true" className="h-5 w-5" />
    </Link>
  );
}
