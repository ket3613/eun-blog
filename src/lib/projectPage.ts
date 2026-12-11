// 프로젝트 상세 페이지(/projects/[id], /side-projects/[id]) 공용 조회
import { notFound } from "next/navigation";
import { NotFoundError } from "@/lib/backend";
import { getProject } from "@/lib/server/data";
import type { Project } from "@/lib/dataType";

/** 숫자 id 만 허용 (경로 조작 방지). 아니면 null */
export function parseProjectId(raw: string): number | null {
    return /^\d{1,9}$/.test(raw) ? Number(raw) : null;
}

/** 없으면 notFound(), 그 밖의 오류는 error.tsx 가 처리 */
export async function loadProject(rawId: string): Promise<Project> {
    const id = parseProjectId(rawId);
    if (id == null) notFound();
    try {
        return await getProject(id);
    } catch (e) {
        if (e instanceof NotFoundError) notFound();
        throw e;
    }
}
