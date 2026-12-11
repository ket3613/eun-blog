"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import LoginModal from "@/components/LoginModal";
import s from "@/styles/site.module.css";

const items = [
    { href: "/profile", label: "프로필" },
    { href: "/stack", label: "기술 지도" },
    { href: "/projects", label: "프로젝트" },
    { href: "/side-projects", label: "사이드 프로젝트" },
    { href: "/troubleshooting", label: "트러블슈팅" },
    { href: "/server-stats", label: "서버 현황" },
];

export default function SiteHeader() {
    const pathname = usePathname();
    const [showLogin, setShowLogin] = useState(false);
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

    function handleManageClick(e: React.MouseEvent) {
        if (loggedIn) return; // 로그인 상태면 링크 그대로 이동
        e.preventDefault();
        setShowLogin(true);
    }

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
                                {it.label}
                            </Link>
                        );
                    })}
                </nav>

                <div className={s.admin}>
                    <Link
                        href="/manage"
                        // 로그아웃 상태에서 미리 가져오면 /login 리다이렉트가 라우터 캐시에 남아
                        // 로그인 직후에도 로그인 화면으로 돌아가므로 미리 가져오지 않는다
                        prefetch={false}
                        onClick={handleManageClick}
                        aria-current={onManage ? "page" : undefined}
                        className={`${s.adminLink} ${onManage ? s.navActive : ""}`}
                    >
                        {loggedIn ? "프로젝트 관리" : "관리자 로그인"}
                    </Link>
                    {loggedIn && (
                        <button type="button" onClick={handleLogout} className={s.adminLink}>
                            로그아웃
                        </button>
                    )}
                </div>
            </div>

            {showLogin && (
                <LoginModal
                    onClose={() => setShowLogin(false)}
                    onSuccess={() => {
                        // 라우터 캐시를 거치지 않도록 전체 이동 (로그인 페이지와 같은 이유)
                        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
                        window.location.assign("/manage");
                    }}
                />
            )}
        </header>
    );
}
