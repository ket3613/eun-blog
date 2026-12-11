import { statusLabel } from "@/lib/format";
import s from "@/styles/side-projects.module.css";

// 운영 중·완료는 결과 표시(--add), 중단은 --del, 진행 중은 강조색(--brand)
const TONE: Record<string, string> = {
    RUNNING: s.statusDone,
    DONE: s.statusDone,
    PAUSED: s.statusPaused,
    IN_PROGRESS: s.statusActive,
};

/** 사이드 프로젝트 진행 상태 배지. 상태가 없거나 모르는 값이면 그리지 않는다 */
export default function StatusBadge({ status }: { status?: string | null }) {
    const label = statusLabel(status);
    if (!status || !label) return null;
    return <span className={`${s.status} ${TONE[status] ?? ""}`}>{label}</span>;
}
