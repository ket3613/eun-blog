import type { Metadata } from "next";
import SideProjectCards from "@/components/SideProjectCards";
import { getSideProjects } from "@/lib/backend";
import type { Project } from "@/lib/dataType";
import c from "@/styles/page.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
    title: "사이드 프로젝트",
    description: "업무 밖에서 직접 만들고 운영하는 프로젝트. 각 카드에서 화면과 기술, 한 일을 볼 수 있습니다.",
};

export default async function SideProjectsPage() {
    let projects: Project[] = [];
    let failed = false;
    try {
        projects = await getSideProjects();
    } catch (e) {
        console.error("[side-projects]", e);
        failed = true;
    }

    return (
        <div className="page">
            <header className={c.head}>
                <h1 className={c.h1}>사이드 프로젝트</h1>
                <p className={c.lead}>업무 밖에서 직접 만들고 운영하는 프로젝트입니다.</p>
            </header>

            {failed && (
                <p className={c.empty} role="alert">
                    사이드 프로젝트를 불러오지 못했습니다. API 서버가 응답하지 않습니다. 잠시 후 새로고침해 주세요.
                </p>
            )}
            {!failed && projects.length === 0 && (
                <p className={c.empty} role="status">사이드 프로젝트를 준비하고 있습니다.</p>
            )}
            {projects.length > 0 && <SideProjectCards projects={projects} />}
        </div>
    );
}
