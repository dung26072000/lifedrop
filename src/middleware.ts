import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const user = req.auth?.user;

  if (pathname.startsWith("/admin") && pathname !== "/admin/login" && user?.kind !== "staff") {
    return NextResponse.redirect(new URL("/admin/login", req.nextUrl));
  }
  if (pathname.startsWith("/portal") && user?.kind !== "donor") {
    return NextResponse.redirect(new URL("/login", req.nextUrl));
  }
  return NextResponse.next();
});

export const config = { matcher: ["/admin/:path*", "/portal/:path*"] };
