import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectDetail from "@/components/ProjectDetail";
import { getProject } from "@/lib/server/data";
import { loadProject, parseProjectId } from "@/lib/projectPage";
import { connection } from "next/server";

// 상세 화면은 id 마다 요청 때 데이터를 찾아 그리므로, 이동할 때 페이지가 준비될 때까지 기다린다 (없으면 404)
export const instant = false;

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const id = parseProjectId((await params).id);
    if (id == null) return { title: "사이드 프로젝트" };
    try {
        const p = await getProject(id);
        return { title: p.name, description: p.summary };
    } catch {
        return { title: "사이드 프로젝트" };
    }
}

export default async function SideProjectDetailPage({ params }: Props) {
    await connection(); // 요청 때 렌더링 (CSP nonce). 데이터는 'use cache' 로 캐시된다
    const p = await loadProject((await params).id);
    // 회사·개인 프로젝트는 이 메뉴에서 보여 주지 않는다
    if (p.kind !== "SIDE") notFound();
    return <ProjectDetail project={p} back={{ href: "/side-projects", label: "사이드 프로젝트 목록" }} />;
}
