import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return supabaseResponse;
  }

  const supabase = createServerClient<Database>(url, key, {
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
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isAuthPage =
    pathname.startsWith("/dang-nhap") ||
    pathname.startsWith("/dang-ky") ||
    pathname.startsWith("/auth/callback");

  const isProtected =
    pathname.startsWith("/ban-tin") ||
    pathname.startsWith("/ho-so") ||
    pathname.startsWith("/tin-nhan") ||
    pathname.startsWith("/video-ngan") ||
    pathname.startsWith("/thong-bao") ||
    pathname.startsWith("/tim-kiem");

  if (!user && isProtected) {
    const u = request.nextUrl.clone();
    u.pathname = "/dang-nhap";
    u.searchParams.set("next", pathname);
    return NextResponse.redirect(u);
  }

  if (user && isAuthPage && !pathname.startsWith("/auth/callback")) {
    const u = request.nextUrl.clone();
    u.pathname = "/ban-tin";
    return NextResponse.redirect(u);
  }

  return supabaseResponse;
}
