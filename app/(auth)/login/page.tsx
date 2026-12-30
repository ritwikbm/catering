
import Link from "next/link";
import LoginForm from "../../../components/auth/login-form";

type LoginSearchParams = {
  next?: string;
  check_email?: string;
  role?: string;
  error?: string;
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams?: Promise<LoginSearchParams> | LoginSearchParams;
}) {
  const params = (await Promise.resolve(searchParams)) || {};

  return (
    <div className="mx-auto flex w-full max-w-md flex-col justify-center px-4 py-10 sm:py-16">
      <h1 className="text-2xl font-semibold text-forest-deep">
        Welcome back
      </h1>

      <p className="mt-1 text-sm text-muted">
        Sign in to manage your bookings and enquiries.
      </p>

      <LoginForm
        nextPath={params.next || "/dashboard"}
        showCheckEmail={params.check_email === "1"}
        isVendor={params.role === "vendor"}
        confirmationError={params.error === "confirmation"}
      />

      <p className="mt-6 text-center text-sm text-muted">
        New to CaterHub?{" "}
        <Link
          href="/register"
          className="font-medium text-forest hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
