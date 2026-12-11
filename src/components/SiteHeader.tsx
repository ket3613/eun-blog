"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import s from "@/styles/site.module.css";

// 서버 현황은 방문자가 이력서를 읽는 흐름과 떨어져 있어 하단 영역 링크로만 둔다
const items = [
    { href: "/profile", label: "프로필" },
    { href: "/stack", label: "기술 지도" },
    { href: "/projects", label: "프로젝트" },
    { href: "/side-projects", label: "사이드 프로젝트", short: "사이드" },
    { href: "/troubleshooting", label: "트러블슈팅" },
];

export default function SiteHeader() {
    const pathname = usePathname();
    const [loggedIn, setLoggedIn] = useState(false);
    const navRef = useRef<HTMLElement>(null);
    // 좁은 화면에서 메뉴가 가로로 넘칠 때, 더 있는 쪽 가장자리를 흐리게 해 스크롤할 수 있음을 알린다
    const [overflow, setOverflow] = useState<{ start: boolean; end: boolean }>({ start: false, end: false });

    useEffect(() => {
        const nav = navRef.current;
        if (!nav) return;
        const update = () => {
            const max = nav.scrollWidth - nav.clientWidth;
            const next = { start: nav.scrollLeft > 2, end: max - nav.scrollLeft > 2 };
            setOverflow((prev) => (prev.start === next.start && prev.end === next.end ? prev : next));
        };
        // 현재 메뉴가 가려져 있으면 보이는 곳으로 옮긴다
        nav.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
        update();
        nav.addEventListener("scroll", update, { passive: true });
        window.addEventListener("resize", update);
        return () => {
            nav.removeEventListener("scroll", update);
            window.removeEventListener("resize", update);
        };
    }, [pathname]);

    useEffect(() => {
        let alive = true;
        fetch("/api/session", { cache: "no-store" })
            .then((res) => res.json())
            .then((data) => alive && setLoggedIn(!!data.loggedIn))
            .catch(() => alive && setLoggedIn(false));
        return () => { alive = false; };
    }, [pathname]);

    async function handleLogout() {
        await fetch("/api/logout", { method: "POST" }).catch(() => undefined);
        setLoggedIn(false);
        // 관리 화면이 라우터 캐시에 남지 않도록 전체 이동
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = "/";
    }

    const onManage = pathname.startsWith("/manage");

    return (
        <header className={s.header}>
            <div className={`page ${s.bar}`}>
                <Link href="/profile" className={s.brand}>
                    강은택
                    <span className={s.brandRole}>백엔드 개발자</span>
                </Link>

                <nav
                    ref={navRef}
                    className={s.nav}
                    aria-label="주요 메뉴"
                    data-fade-start={overflow.start || undefined}
                    data-fade-end={overflow.end || undefined}
                >
                    {items.map((it) => {
                        const active = pathname.startsWith(it.href);
                        return (
                            <Link
                                key={it.href}
                                href={it.href}
                                aria-current={active ? "page" : undefined}
                                className={`${s.navLink} ${active ? s.navActive : ""}`}
                            >
                                {it.short ? (
                                    <>
                                        <span className={s.labelLong}>{it.label}</span>
                                        <span className={s.labelShort} aria-hidden="true">{it.short}</span>
                                    </>
                                ) : it.label}
                            </Link>
                        );
                    })}
                </nav>

                {/* 방문자에게는 관리 메뉴를 보이지 않는다. 로그인은 하단 영역의 '관리자' 링크(/login)로 한다 */}
                {loggedIn && (
                    <div className={s.admin}>
                        <Link
                            href="/manage"
                            prefetch={false}
                            aria-current={onManage ? "page" : undefined}
                            className={`${s.adminLink} ${onManage ? s.navActive : ""}`}
                        >
                            프로젝트 관리
                        </Link>
                        <button type="button" onClick={handleLogout} className={s.adminLink}>
                            로그아웃
                        </button>
                    </div>
                )}
            </div>
        </header>
    );
}
