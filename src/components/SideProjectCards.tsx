import Link from "next/link";
import StatusBadge from "@/components/StatusBadge";
import { projectImageSrc } from "@/lib/backend";
import type { Project } from "@/lib/dataType";
import { safeHref } from "@/lib/format";
import s from "@/styles/side-projects.module.css";

/** 이미지가 없을 때 썸네일 자리에 넣는 첫 글자 */
function initial(name: string): string {
    return Array.from(name.replace(/^[^\p{L}\p{N}]+/u, ""))[0]?.toUpperCase() ?? "";
}

/** 사이드 프로젝트 카드 목록. 카드 전체가 상세로 가는 링크이고, GitHub·사이트 링크는 따로 둔다 */
export default function SideProjectCards({ projects }: { projects: Project[] }) {
    return (
        <ul className={s.grid}>
            {projects.map((p) => {
                const image = projectImageSrc(p);
                const site = safeHref(p.url);
                const repo = safeHref(p.repoUrl);
                const tags = p.stack.slice(0, 5);
                return (
                    <li key={p.id} className={s.card}>
                        <div className={s.thumb}>
                            {image ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={image} alt="" loading="lazy" decoding="async" />
                            ) : (
                                <span className={s.thumbEmpty} aria-hidden="true">{initial(p.name)}</span>
                            )}
                        </div>
                        <div className={s.body}>
                            <div className={s.titleRow}>
                                <h2 className={s.name}>
                                    <Link href={`/side-projects/${p.id}`} className={s.cardLink}>{p.name}</Link>
                                </h2>
                                <StatusBadge status={p.status} />
                            </div>
                            {p.summary && <p className={s.summary}>{p.summary}</p>}
                            {tags.length > 0 && (
                                <ul className={s.tags} aria-label="사용 기술">
                                    {tags.map((t) => <li key={t.stackName}>{t.stackName}</li>)}
                                    {p.stack.length > tags.length && <li>+{p.stack.length - tags.length}</li>}
                                </ul>
                            )}
                            <div className={s.foot}>
                                {p.period && <span className={s.period}>{p.period}</span>}
                                {(site || repo) && (
                                    <span className={s.links}>
                                        {repo && <a href={repo} target="_blank" rel="noopener noreferrer">GitHub<span className="sr-only"> (새 창)</span></a>}
                                        {site && <a href={site} target="_blank" rel="noopener noreferrer">사이트<span className="sr-only"> (새 창)</span></a>}
                                    </span>
                                )}
                            </div>
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}
