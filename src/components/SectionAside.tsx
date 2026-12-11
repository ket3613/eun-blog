import c from "@/styles/page.module.css";

export type TocItem = { id: string; label: string };

/**
 * 섹션 왼쪽 열: 제목, 설명, 그리고 항목이 여러 개면 항목으로 바로 가는 목차.
 * 넓은 화면에서는 스크롤해도 왼쪽에 붙어 있어 긴 목록에서 지금 위치와 다른 항목을 바로 찾을 수 있다.
 */
export default function SectionAside({
    titleId,
    title,
    note,
    toc = [],
}: {
    titleId: string;
    title: string;
    note?: string;
    toc?: TocItem[];
}) {
    return (
        <div className={toc.length > 1 ? c.aside : undefined}>
            <h2 id={titleId} className={c.sectionTitle}>{title}</h2>
            {note && <p className={c.sectionNote}>{note}</p>}
            {toc.length > 1 && (
                <nav className={c.toc} aria-label={`${title} 목차`}>
                    <ol>
                        {toc.map((t) => (
                            <li key={t.id}>
                                <a href={`#${t.id}`}>{t.label}</a>
                            </li>
                        ))}
                    </ol>
                </nav>
            )}
        </div>
    );
}
