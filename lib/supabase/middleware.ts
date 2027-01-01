import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

type CookieToSet = {
  name: string;
  value: string;
  options?: CookieOptions;
};

export async function updateSession(request: NextRequest) {
  const pendingCookies: CookieToSet[] = [];
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: CookieToSet[]) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });
          pendingCookies.push(...cookiesToSet);
          response = NextResponse.next({ request });
          pendingCookies.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const claims = claimsError ? null : claimsData?.claims;
  const userId = typeof claims?.sub === "string" ? claims.sub : null;
  const userEmail = typeof claims?.email === "string" ? claims.email : "";

  const path = request.nextUrl.pathname;
  const isAuthPage = path.startsWith("/login") || path.startsWith("/register");
  const isProtected = [
    "/dashboard",
    "/vendor",
    "/corporate",
    "/admin",
    "/profile",
  ].some((prefix) => path === prefix || path.startsWith(prefix + "/"));

  let profile: { full_name?: string | null; is_suspended?: boolean | null } | null = null;
  // Profile/suspension data is only needed for protected workspace routes.
  // Public pages can use the already-verified JWT claims without another DB round trip.
  if (userId && isProtected && path !== "/account-suspended") {
    const { data } = await supabase
      .from("profiles")
      .select("full_name, is_suspended")
      .eq("id", userId)
      .maybeSingle();
    profile = data;

    if (profile?.is_suspended === true) {
      const url = request.nextUrl.clone();
      url.pathname = "/account-suspended";
      url.search = "";
      const redirectResponse = NextResponse.redirect(url);
      pendingCookies.forEach(({ name, value, options }) => {
        redirectResponse.cookies.set(name, value, options);
      });
      return redirectResponse;
    }
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete("x-caterhub-user-id");
  requestHeaders.delete("x-caterhub-user-email");
  requestHeaders.delete("x-caterhub-user-name");
  requestHeaders.set("x-caterhub-pathname", path);

  if (userId) {
    const userMetadata = claims?.user_metadata as Record<string, unknown> | undefined;
    const claimName =
      (typeof userMetadata?.full_name === "string" && userMetadata.full_name) ||
      (typeof userMetadata?.name === "string" && userMetadata.name) ||
      "";
    requestHeaders.set("x-caterhub-user-id", userId);
    requestHeaders.set("x-caterhub-user-email", userEmail);
    requestHeaders.set("x-caterhub-user-name", encodeURIComponent(profile?.full_name || claimName));
  }

  response = NextResponse.next({ request: { headers: requestHeaders } });
  pendingCookies.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options);
  });

  if (isProtected && !userId) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", path);
    const redirectResponse = NextResponse.redirect(url);
    pendingCookies.forEach(({ name, value, options }) => {
      redirectResponse.cookies.set(name, value, options);
    });
    return redirectResponse;
  }

  if (isAuthPage && userId) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    const redirectResponse = NextResponse.redirect(url);
    pendingCookies.forEach(({ name, value, options }) => {
      redirectResponse.cookies.set(name, value, options);
    });
    return redirectResponse;
  }

  return response;
}
