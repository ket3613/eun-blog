import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectDetail from "@/components/ProjectDetail";
import { getProject } from "@/lib/backend";
import { loadProject, parseProjectId } from "@/lib/projectPage";

export const dynamic = "force-dynamic";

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
    const p = await loadProject((await params).id);
    // 회사·개인 프로젝트는 이 메뉴에서 보여 주지 않는다
    if (p.kind !== "SIDE") notFound();
    return <ProjectDetail project={p} back={{ href: "/side-projects", label: "사이드 프로젝트 목록" }} />;
}
