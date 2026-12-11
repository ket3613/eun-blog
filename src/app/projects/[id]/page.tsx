import type { Metadata } from "next";
import { redirect } from "next/navigation";
import ProjectDetail from "@/components/ProjectDetail";
import { loadProject, parseProjectId } from "@/lib/projectPage";
import { getProject } from "@/lib/backend";

export const dynamic = "force-dynamic";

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
    const p = await loadProject((await params).id);
    // 사이드 프로젝트는 사이드 프로젝트 메뉴의 상세로 보낸다 (프로필 등 예전 링크 대응)
    if (p.kind === "SIDE") redirect(`/side-projects/${p.id}`);
    return <ProjectDetail project={p} back={{ href: "/projects", label: "프로젝트 목록" }} />;
}
