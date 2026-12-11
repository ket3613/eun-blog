import type { NextConfig } from 'next';

// Content-Security-Policy 는 요청마다 nonce 를 새로 만들어야 해서 src/proxy.ts 에서 붙인다.

const nextConfig: NextConfig = {
    output: process.env.NEXT_OUTPUT === 'export' ? 'export' : 'standalone',
    poweredByHeader: false,
    // 데이터 캐시는 'use cache' + cacheLife/cacheTag 로 정한다 (src/lib/server/data.ts)
    cacheComponents: true,
    async headers() {
        return [
            {
                source: '/(.*)',
                headers: [
                    { key: 'X-Frame-Options', value: 'DENY' },
                    { key: 'X-Content-Type-Options', value: 'nosniff' },
                    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
                    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
                    { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
                    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
                ],
            },
            {
                // 로그인/관리 화면은 검색엔진 색인 및 캐시 제외
                source: '/(login|manage)(.*)',
                headers: [
                    { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
                    { key: 'Cache-Control', value: 'no-store' },
                ],
            },
        ];
    },
};

export default nextConfig;
