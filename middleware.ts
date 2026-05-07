import { NextRequest, NextResponse } from "next/server";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/api/auth") || pathname === "/hagana/login") {
    return NextResponse.next();
  }

  if (pathname.startsWith("/hagana")) {
    const session = req.cookies.get("hagana_session");
    const secret = process.env.AUTH_SECRET || "";
    if (!session || session.value !== secret) {
      return NextResponse.redirect(new URL("/hagana/login", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/hagana/:path*"],
};
