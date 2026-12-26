import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SECURITY_OPTIONS } from "@/lib/security/http";
import { getSupabaseEnv } from "./env";

export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isProtectedAdminRoute =
    pathname.startsWith("/admin") && pathname !== "/admin/login";
  const isProtectedPortalRoute =
    pathname.startsWith("/portal") && pathname !== "/portal/login";

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const { url, anonKey, isConfigured } = getSupabaseEnv();

  // Always prevent CDN/browser caching of protected admin, portal, and login routes
  const applyNoStore = (res: NextResponse) => {
    res.headers.set("Cache-Control", "private, no-store, max-age=0, must-revalidate");
    res.headers.set("CDN-Cache-Control", "no-store");
    res.headers.set("Vercel-CDN-Cache-Control", "no-store");
    res.headers.set("Pragma", "no-cache");
    res.headers.set("X-Content-Type-Options", "nosniff");
    return res;
  };

  if (isProtectedAdminRoute || isProtectedPortalRoute || pathname === "/admin/login" || pathname === "/portal/login") {
    applyNoStore(response);
  }

  // Fail closed when Supabase credentials are not configured on protected routes
  if (!isConfigured) {
    if (isProtectedAdminRoute || isProtectedPortalRoute) {
      return applyNoStore(
        NextResponse.json(
          { error: "Authentication configuration is unavailable. Access denied." },
          { status: 503 }
        )
      );
    }
    return response;
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      get(name: string) {
        return request.cookies.get(name)?.value;
      },
      set(name: string, value: string, options: CookieOptions) {
        request.cookies.set({
          name,
          value,
          ...options,
        });
        response = NextResponse.next({
          request: {
            headers: request.headers,
          },
        });
        response.cookies.set({
          name,
          value,
          ...options,
          httpOnly: options.httpOnly ?? COOKIE_SECURITY_OPTIONS.httpOnly,
          sameSite: options.sameSite ?? COOKIE_SECURITY_OPTIONS.sameSite,
          secure: options.secure ?? COOKIE_SECURITY_OPTIONS.secure,
          path: options.path ?? COOKIE_SECURITY_OPTIONS.path,
        });
      },
      remove(name: string, options: CookieOptions) {
        request.cookies.set({
          name,
          value: "",
          ...options,
        });
        response = NextResponse.next({
          request: {
            headers: request.headers,
          },
        });
        response.cookies.set({
          name,
          value: "",
          ...options,
          httpOnly: options.httpOnly ?? COOKIE_SECURITY_OPTIONS.httpOnly,
          sameSite: options.sameSite ?? COOKIE_SECURITY_OPTIONS.sameSite,
          secure: options.secure ?? COOKIE_SECURITY_OPTIONS.secure,
          path: options.path ?? COOKIE_SECURITY_OPTIONS.path,
        });
      },
    },
  });

  // Avoid unnecessary Supabase auth round-trips on public marketing/catalog routes
  // when no Supabase auth cookie is present.
  const hasAuthCookie = request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-"));
  const isAuthRoute = pathname.startsWith("/auth/");
  const isAdminLoginRoute = pathname === "/admin/login";
  const isPortalLoginRoute = pathname === "/portal/login";

  if (
    !isProtectedAdminRoute &&
    !isProtectedPortalRoute &&
    !isAdminLoginRoute &&
    !isPortalLoginRoute &&
    !isAuthRoute &&
    !hasAuthCookie
  ) {
    return response;
  }

  // Refresh auth session securely
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Enforce authentication for all protected admin routes
  if (isProtectedAdminRoute && !user) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/admin/login";
    redirectUrl.searchParams.set("redirect", pathname);
    const redirectResponse = NextResponse.redirect(redirectUrl);
    redirectResponse.headers.set("Cache-Control", "private, no-store");
    return redirectResponse;
  }

  // Enforce authentication for all protected customer portal routes
  if (isProtectedPortalRoute && !user) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/portal/login";
    redirectUrl.searchParams.set("redirect", pathname);
    const redirectResponse = NextResponse.redirect(redirectUrl);
    redirectResponse.headers.set("Cache-Control", "private, no-store");
    return redirectResponse;
  }

  // If logged-in user navigates to /admin/login, redirect to /admin dashboard
  if (isAdminLoginRoute && user) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/admin";
    return NextResponse.redirect(redirectUrl);
  }

  if (isProtectedAdminRoute || isProtectedPortalRoute) {
    response.headers.set("Cache-Control", "private, no-store");
  }

  return response;
}
