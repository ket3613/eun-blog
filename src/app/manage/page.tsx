import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/adminAuth";
import { getProjectsFresh } from "@/lib/server/data";
import type { Project } from "@/lib/dataType";
import ManageProjects from "@/components/ManageProjects";
import { connection } from "next/server";

export const metadata: Metadata = {
    title: "프로젝트 관리",
    robots: { index: false, follow: false },
};

export default async function ManagePage() {
    await connection(); // 요청 때 렌더링 (CSP nonce). 관리 화면은 캐시 없이 최신 목록을 받는다
    // proxy 에서 1차로 막지만, 페이지에서도 한 번 더 확인 (심층 방어)
    if (!(await requireAuth())) redirect("/login");

    let projects: Project[] = [];
    try {
        projects = await getProjectsFresh();
    } catch (e) {
        console.error("[manage]", e);
    }
    return <ManageProjects initialProjects={projects} />;
}
