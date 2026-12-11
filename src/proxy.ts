import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth";
import { API_BASE } from "@/lib/config";

/**
 * 모든 페이지 요청에서
 * 1) 요청마다 새 nonce 로 Content-Security-Policy 를 만든다. Next.js 가 요청 헤더의 CSP 에서 nonce 를 읽어
 *    프레임워크 스크립트에 자동으로 붙이므로 script-src 에 'unsafe-inline' 이 필요 없다.
 * 2) /login, /manage 는 로그인 여부로 1차 분기한다 (실제 권한 확인은 페이지·Route Handler 의 requireAuth()).
 */
export async function proxy(req: NextRequest) {
    const { pathname } = req.nextUrl;

    if (pathname === "/login" || pathname.startsWith("/manage")) {
        const token = req.cookies.get("session")?.value;
        const valid = token ? await verifyToken(token) : null;
        // 이미 로그인한 상태로 로그인 화면에 오면 바로 프로젝트 관리로 보낸다
        if (pathname === "/login" && valid) return NextResponse.redirect(new URL("/manage", req.url));
        if (pathname !== "/login" && !valid) return NextResponse.redirect(new URL("/login", req.url));
    }

    const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
    const csp = contentSecurityPolicy(nonce);

    const requestHeaders = new Headers(req.headers);
    requestHeaders.set("x-nonce", nonce);
    requestHeaders.set("Content-Security-Policy", csp);

    const res = NextResponse.next({ request: { headers: requestHeaders } });
    res.headers.set("Content-Security-Policy", csp);
    return res;
}

const REACT_TIMING_SCRIPT_HASH = "sha256-7mu4H06fwDCjmnxxr/xNHyuQC6pLTHr4M2E4jXw5WZs=";

function contentSecurityPolicy(nonce: string): string {
    const isDev = process.env.NODE_ENV === "development";
    return [
        "default-src 'self'",
        `connect-src 'self' ${API_BASE} https://cloudflareinsights.com`,
        // 'strict-dynamic' 은 쓰지 않는다: Cloudflare 가 넣는 Web Analytics 스크립트(nonce 없음)를 주소로 허용해야 하기 때문
        // 'unsafe-eval' 은 개발 모드(React 디버깅)에서만 필요하다
        // sha256 해시는 미리 만든 정적 HTML 에 들어가는 React 의 고정 인라인 스크립트
        //   requestAnimationFrame(function(){$RT=performance.now()});
        // 정적 HTML 에는 요청별 nonce 를 넣을 수 없어 해시로 허용한다 (React 가 이 문구를 바꾸면 콘솔 경고만 생긴다)
        `script-src 'self' 'nonce-${nonce}' '${REACT_TIMING_SCRIPT_HASH}'${isDev ? " 'unsafe-eval'" : ""} https://static.cloudflareinsights.com`,
        // 컴포넌트의 style 속성(애니메이션 순서 등)은 nonce 로 허용할 수 없어 스타일만 'unsafe-inline' 을 유지한다
        "style-src 'self' 'unsafe-inline'",
        // 사이드 프로젝트 대표 이미지는 API 서버(/api/projects/{id}/image)에서 받는다
        `img-src 'self' data: blob: ${API_BASE}`,
        "font-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
    ].join("; ");
}

export const config = {
    matcher: [
        // API·정적 파일·이미지 최적화·메타데이터 파일은 제외하고, 링크 미리 가져오기(prefetch) 요청도 제외한다
        {
            source: "/((?!api|_next/static|_next/image|favicon.ico|robots.txt|.*\\.(?:png|jpe?g|svg|webp|ico)$).*)",
            missing: [
                { type: "header", key: "next-router-prefetch" },
                { type: "header", key: "purpose", value: "prefetch" },
            ],
        },
    ],
};
