
import Link from "next/link";
import { ArrowRight, Inbox } from "lucide-react";

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <div className="flex flex-col items-center rounded-[22px] border border-dashed border-[#E7DED2] bg-white px-6 py-12 text-center sm:py-14">
      <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[#F5F1EA] text-[#A56B4D]">
        <Inbox className="h-6 w-6" strokeWidth={1.7} />
      </div>

      <h3 className="mt-5 text-base font-semibold tracking-tight text-[#263A30]">
        {title}
      </h3>

      <p className="mt-2 max-w-md text-sm leading-6 text-[#89847C]">
        {description}
      </p>

      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="mt-6 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#1F4E3D] px-4 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#143A2C] hover:shadow-md"
        >
          {actionLabel}
          <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}
