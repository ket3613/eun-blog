// Spring 백엔드(공개 API) 호출 공통 함수. 서버/클라이언트 양쪽에서 쓸 수 있는 것만 둔다.
// 서버 컴포넌트가 쓰는 캐시된 조회 함수는 src/lib/server/data.ts ('use cache') 에 있다.
import { API_BASE, apiBase } from "@/lib/config";
import type { ApiResponse, Project, ProjectImage, ServerStats } from "@/lib/dataType";

/** 백엔드가 404 를 돌려준 경우. 페이지에서 notFound() 로 바꿔 쓴다. */
export class NotFoundError extends Error {}

/** 백엔드를 그대로 호출한다 (캐시 없음). 캐시는 호출하는 쪽('use cache' 함수)에서 정한다. */
export async function fetchData<T>(path: string): Promise<T> {
    const res = await fetch(`${apiBase()}${path}`, {
        cache: "no-store",
        headers: { accept: "application/json" },
    });
    if (res.status === 404) throw new NotFoundError(`API ${path} 없음`);
    if (!res.ok) throw new Error(`API ${path} 실패 (${res.status})`);
    const body = (await res.json()) as ApiResponse<T>;
    if (!body.success || body.data == null) throw new Error(`API ${path} 응답 오류`);
    return body.data;
}

export function normalizeProject(p: Project): Project {
    return { ...p, stack: p.stack ?? [], metrics: p.metrics ?? [], achievements: p.achievements ?? [], images: p.images ?? [] };
}

/** 서버 현황 (브라우저에서 30초마다 직접 조회, 캐시 없음) */
export function getServerStats(): Promise<ServerStats> {
    return fetchData<ServerStats>("/api/server-stats");
}

/** 대표 이미지 주소 (브라우저가 공개 API 에서 바로 받는다). API 가 준 경로가 아니면 null */
export function projectImageSrc(p: Pick<Project, "imageUrl">): string | null {
    const path = p.imageUrl;
    if (!path || !/^\/api\/projects\/\d+\/image\?v=[\w.-]+$/.test(path)) return null;
    return `${API_BASE}${path}`;
}

/** 상세 페이지 화면 이미지 주소. API 가 준 경로가 아니면 null */
export function galleryImageSrc(image: Pick<ProjectImage, "imageUrl">): string | null {
    const path = image.imageUrl;
    if (!path || !/^\/api\/projects\/\d+\/images\/\d+\?v=[\w.-]+$/.test(path)) return null;
    return `${API_BASE}${path}`;
}

export function projectPdfUrl(id: Project["id"]): string {
    return `${API_BASE}/api/projects/${encodeURIComponent(String(id))}/pdf`;
}
