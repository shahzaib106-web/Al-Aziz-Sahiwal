import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getDbSchema, getSupabasePublicEnv } from "@/lib/utils";

function makeLoginUrl(request: NextRequest): URL {
  const url = new URL(request.url);
  const hostHeader = request.headers.get("host");
  if (hostHeader) url.host = hostHeader;
  url.pathname = "/login";
  url.search = "";
  url.hash = "";
  return url;
}

export async function updateSession(request: NextRequest) {
  const { url, anonKey, isConfigured } = getSupabasePublicEnv();
  const pathname = request.nextUrl.pathname;
  const isProtectedAdminRoute = pathname.startsWith("/admin");

  if (!isConfigured) {
    if (isProtectedAdminRoute) {
      const loginUrl = makeLoginUrl(request);
      loginUrl.searchParams.set("error", "config");
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    db: { schema: getDbSchema() },
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      }
    }
  });

  // Refreshes session cookies for all non-API routes and enforces auth on /admin/*.
  // Profile role checks run server-side in /admin/layout.tsx and server actions.
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (isProtectedAdminRoute && !user) {
    const loginUrl = makeLoginUrl(request);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return supabaseResponse;
}
