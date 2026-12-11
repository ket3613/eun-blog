import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth";

export async function middleware(req: NextRequest) {
  const token = req.cookies.get("session")?.value;
  const valid = token ? await verifyToken(token) : null;

  // 이미 로그인한 상태로 로그인 화면에 오면 바로 프로젝트 관리로 보낸다
  if (req.nextUrl.pathname === "/login") {
    return valid ? NextResponse.redirect(new URL("/manage", req.url)) : NextResponse.next();
  }

  if (!valid) return NextResponse.redirect(new URL("/login", req.url));
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/manage/:path*",
  ],
};
