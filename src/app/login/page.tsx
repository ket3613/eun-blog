"use client";
import LoginForm from "@/components/LoginForm";
import s from "@/styles/auth.module.css";

export default function LoginPage() {
    return (
        <section className={`page ${s.page}`}>
            <div className={s.card}>
                <h1 className={s.title}>관리자 로그인</h1>
                <p className={s.sub}>프로젝트 관리는 로그인이 필요합니다.</p>
                <LoginForm
                    autoFocus
                    // 로그인 전에 받아 둔 /manage 미리 가져오기(→ /login 리다이렉트)가 클라이언트 라우터 캐시에
                    // 남아 있으면 router.replace 가 다시 로그인 화면을 보여 준다. 전체 이동으로 새로 요청한다.
                    onSuccess={() => window.location.replace("/manage")}
                />
            </div>
        </section>
    );
}
