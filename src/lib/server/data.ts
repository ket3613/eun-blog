import "server-only";
// 서버 컴포넌트용 포트폴리오 데이터 조회. Next.js 16 Cache Components('use cache')로 캐시한다.
// - 포트폴리오 내용은 자주 바뀌지 않아 'minutes' 프로필(1분마다 뒤에서 갱신, 최대 1시간 보관)을 쓴다.
//   DB 를 직접 고친 경우에도 1분 안에 반영된다.
// - 관리 화면에서 데이터를 바꾸면 backendProxy 가 revalidateTag(PORTFOLIO_TAG) 로 바로 비운다.
// - 오류(throw)는 캐시되지 않으므로 다음 요청에서 다시 시도한다.
import { cacheLife, cacheTag } from "next/cache";
import { fetchData, normalizeProject, NotFoundError } from "@/lib/backend";
import type { Profile, Project, Troubleshooting } from "@/lib/dataType";

export const PORTFOLIO_TAG = "portfolio";

/** 'use cache' 결과는 직렬화되어 에러 클래스가 보존되지 않으므로, 404 는 null 로 캐시하고 밖에서 NotFoundError 로 되돌린다 */
async function cachedOrNull<T>(path: string): Promise<T | null> {
    "use cache";
    cacheLife("minutes");
    cacheTag(PORTFOLIO_TAG);
    try {
        return await fetchData<T>(path);
    } catch (e) {
        if (e instanceof NotFoundError) return null;
        throw e;
    }
}

async function cached<T>(path: string): Promise<T> {
    const data = await cachedOrNull<T>(path);
    if (data === null) throw new NotFoundError(`API ${path} 없음`);
    return data;
}

export async function getProfile(userName: string): Promise<Profile> {
    const p = await cached<Profile>(`/api/users/getUser?userName=${encodeURIComponent(userName)}`);
    return {
        ...p,
        skills: p.skills ?? [],
        experience: p.experience ?? [],
        competencies: p.competencies ?? [],
        highlights: p.highlights ?? [],
        credentials: p.credentials ?? [],
        upgrades: p.upgrades ?? [],
    };
}

export async function getProjects(): Promise<Project[]> {
    const data = await cached<Project[]>("/api/projects/getProjects");
    return Array.isArray(data) ? data.map(normalizeProject) : [];
}

/** 사이드 프로젝트 메뉴에 나오는 프로젝트 (kind = SIDE) */
export async function getSideProjects(): Promise<Project[]> {
    return (await getProjects()).filter((p) => p.kind === "SIDE");
}

/** 프로젝트 상세 (관련 트러블슈팅 포함). 없으면 NotFoundError */
export async function getProject(id: number): Promise<Project> {
    return normalizeProject(await cached<Project>(`/api/projects/${id}`));
}

export async function getTroubleshooting(): Promise<Troubleshooting[]> {
    const data = await cached<Troubleshooting[]>("/api/troubleshooting");
    return Array.isArray(data) ? data : [];
}

/** 관리 화면용: 캐시 없이 항상 최신 목록 */
export async function getProjectsFresh(): Promise<Project[]> {
    const data = await fetchData<Project[]>("/api/projects/getProjects");
    return Array.isArray(data) ? data.map(normalizeProject) : [];
}
