import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function signOutSuspendedAccount() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login?reason=account_suspended");
}

export default function AccountSuspendedPage() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center px-4 py-12">
      <section className="w-full max-w-md rounded-3xl border border-[#EEE7DE] bg-white p-7 text-center shadow-sm sm:p-9">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#FBEDED] text-[#B24D4D]">
          <span className="text-2xl font-semibold">!</span>
        </div>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight text-[#263A30]">
          Account temporarily suspended
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#77746E]">
          Access to this CaterHub account has been temporarily suspended by the platform team.
          If you believe this is a mistake, please contact CaterHub support.
        </p>
        <form action={signOutSuspendedAccount} className="mt-7">
          <button
            type="submit"
            className="min-h-11 w-full rounded-xl bg-[#263A30] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1D2D25]"
          >
            Sign out
          </button>
        </form>
      </section>
    </main>
  );
}
