import type { Metadata } from "next";
import { redirect } from "next/navigation";
import ProjectDetail from "@/components/ProjectDetail";
import { loadProject, parseProjectId } from "@/lib/projectPage";
import { getProject } from "@/lib/server/data";
import { connection } from "next/server";

// 상세 화면은 id 마다 요청 때 데이터를 찾아 그리므로, 이동할 때 페이지가 준비될 때까지 기다린다 (없으면 404)
export const instant = false;

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const id = parseProjectId((await params).id);
    if (id == null) return { title: "프로젝트" };
    try {
        const p = await getProject(id);
        return { title: p.name, description: p.summary };
    } catch {
        return { title: "프로젝트" };
    }
}

export default async function ProjectDetailPage({ params }: Props) {
    await connection(); // 요청 때 렌더링 (CSP nonce). 데이터는 'use cache' 로 캐시된다
    const p = await loadProject((await params).id);
    // 사이드 프로젝트는 사이드 프로젝트 메뉴의 상세로 보낸다 (프로필 등 예전 링크 대응)
    if (p.kind === "SIDE") redirect(`/side-projects/${p.id}`);
    return <ProjectDetail project={p} back={{ href: "/projects", label: "프로젝트 목록" }} />;
}
