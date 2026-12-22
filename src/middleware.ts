import { NextRequest, NextResponse } from "next/server";
import { COOKIE_RT } from "@/lib/api";

/** Guard cookie: /app/** butuh sesi; /login redirect ke /app bila sudah login. */
export function middleware(req: NextRequest) {
  const hasSession = Boolean(req.cookies.get(COOKIE_RT)?.value);
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/app") && !hasSession) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  if (pathname === "/login" && hasSession) {
    const url = req.nextUrl.clone();
    url.pathname = "/app";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/app/:path*", "/login"],
};
