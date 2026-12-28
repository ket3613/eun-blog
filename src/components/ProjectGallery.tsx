import { galleryImageSrc } from "@/lib/backend";
import type { Project } from "@/lib/dataType";
import s from "@/styles/project-detail.module.css";
import c from "@/styles/page.module.css";

/** 프로젝트 상세의 화면 이미지 목록. 누르면 원본 크기로 새 창에 연다 */
export default function ProjectGallery({ project: p }: { project: Pick<Project, "name" | "images"> }) {
    const images = p.images.flatMap((image) => {
        const src = galleryImageSrc(image);
        return src ? [{ ...image, src }] : [];
    });
    if (images.length === 0) return null;

    return (
        <section className={c.section} aria-labelledby="gallery-title">
            <div>
                <h2 id="gallery-title" className={c.sectionTitle}>화면</h2>
                <p className={c.sectionNote}>이미지를 누르면 원본 크기로 볼 수 있습니다.</p>
            </div>
            <ul className={s.gallery}>
                {images.map((image, i) => (
                    <li key={image.id}>
                        <figure>
                            <a href={image.src} target="_blank" rel="noopener noreferrer">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={image.src} alt={image.caption || `${p.name} 화면 ${i + 1}`} loading="lazy" decoding="async" />
                                <span className="sr-only"> (새 창에서 원본 보기)</span>
                            </a>
                            {image.caption && <figcaption aria-hidden="true">{image.caption}</figcaption>}
                        </figure>
                    </li>
                ))}
            </ul>
        </section>
    );
}
