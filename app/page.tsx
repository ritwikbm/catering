
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <div className="overflow-hidden bg-[#FCFAF7]">
      <section className="relative">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-[#F2E7D9]/50 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-40 h-[420px] w-[420px] rounded-full bg-[#E9EFE8]/60 blur-3xl" />

        <div className="relative mx-auto flex min-h-[650px] max-w-7xl flex-col items-center justify-center px-5 py-24 text-center md:min-h-[740px] md:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#A65C3E]">
            CATERHUB BD
          </p>

          <h1 className="mt-8 max-w-4xl text-5xl font-semibold leading-[1.08] tracking-[-0.05em] text-[#263A30] sm:text-6xl md:text-7xl lg:text-[84px]">
            Good food brings
            <br />
            people <span className="text-[#B96748]">together.</span>
          </h1>

          <p className="mt-7 max-w-lg text-base leading-8 text-[#77746E] md:text-lg">
            Find the right catering for every occasion.
            Make every gathering worth remembering.
          </p>

          <div className="mt-10 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
            <Link href="/register" className="w-full sm:w-auto">
              <Button
                size="lg"
                className="h-13 w-full rounded-xl bg-[#263A30] px-9 text-white shadow-sm hover:bg-[#1B3026] sm:w-auto"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>

            <Link href="/caterers" className="w-full sm:w-auto">
              <Button
                variant="secondary"
                size="lg"
                className="h-13 w-full rounded-xl border border-[#E9DED1] bg-white px-9 text-[#514F49] hover:bg-[#F5F1EB] sm:w-auto"
              >
                Explore Caterers
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="border-t border-[#EEE7DE] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 px-5 py-9 text-center sm:flex-row sm:text-left md:px-8">
          <div>
            <p className="text-sm font-semibold text-[#263A30]">
              Have a catering business?
            </p>
            <p className="mt-1 text-sm text-[#89847C]">
              Bring your business to CaterHub.
            </p>
          </div>

          <Link
            href="/become-a-vendor"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#A65C3E] transition-colors hover:text-[#263A30]"
          >
            Become a Vendor
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
