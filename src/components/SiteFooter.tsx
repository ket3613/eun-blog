import Link from "next/link";
import s from "@/styles/site.module.css";

export default function SiteFooter() {
    return (
        <footer className={s.footer}>
            <div className={`page ${s.footerInner}`}>
                <p>
                    이 사이트는 집에 있는 라즈베리파이 5에서 직접 운영합니다.{" "}
                    <Link href="/server-stats" className="text-link">지금 서버 상태 보기</Link>
                </p>
                {/* 관리 화면 입구. 방문자에게 눈에 띄지 않게 하단에 작게 둔다 */}
                <Link href="/login" prefetch={false} className={s.footerAdmin}>관리자</Link>
            </div>
        </footer>
    );
}
