"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { galleryImageSrc, projectImageSrc } from "@/lib/backend";
import type { Project, ProjectImage } from "@/lib/dataType";
import { statusLabel } from "@/lib/format";
import s from "@/styles/manage.module.css";

interface Props {
    initialProjects: Project[];
}

type Kind = NonNullable<Project["kind"]>;

const KIND_OPTIONS: { value: Kind; label: string }[] = [
    { value: "WORK", label: "회사 프로젝트" },
    { value: "PERSONAL", label: "개인 프로젝트" },
    { value: "SIDE", label: "사이드 프로젝트" },
];
const KIND_LABEL: Record<string, string> = Object.fromEntries(KIND_OPTIONS.map((k) => [k.value, k.label]));
const STATUS_VALUES = ["IN_PROGRESS", "RUNNING", "DONE", "PAUSED"] as const;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_SHOTS = 12; // 화면 이미지 최대 장수 (API 서버와 같은 값)

/** 새로 고른 화면 이미지 (아직 올리지 않음) */
type NewShot = { key: string; file: File; caption: string };

const EMPTY_FORM = {
    name: "",
    kind: "SIDE" as Kind,
    status: "",
    period: "",
    summary: "",
    description: "",
    myRole: "",
    year: "",
    url: "",
    repoUrl: "",
    stackText: "",
};

// "SpringBoot:1" 형식 텍스트 → stack 배열
function parseStack(text: string) {
    return text
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
            const [name, cat] = line.split(":").map((x) => x.trim());
            return { stackName: name, category: Number(cat) || 4 };
        });
}

// stack 배열 → 텍스트
function stackToText(stack: Project["stack"]) {
    return (stack ?? [])
        .map((t) => `${t.stackName}:${t.category}`)
        .join("\n");
}

export default function ManageProjects({ initialProjects }: Props) {
    const router = useRouter();
    const [form, setForm] = useState(EMPTY_FORM);
    const [editingId, setEditingId] = useState<number | string | null>(null);
    const [busy, setBusy] = useState(false);
    const [msg, setMsg] = useState<string | null>(null);
    const [pdfFile, setPdfFile] = useState<File | null>(null);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [removeImage, setRemoveImage] = useState(false);
    // 수정 중인 프로젝트의 현재 대표 이미지 (미리보기)
    const [currentImage, setCurrentImage] = useState<string | null>(null);
    // 상세 페이지 화면 이미지: 저장된 것, 그중 지울 것, 새로 올릴 것
    const [shots, setShots] = useState<ProjectImage[]>([]);
    const [removedShots, setRemovedShots] = useState<number[]>([]);
    const [newShots, setNewShots] = useState<NewShot[]>([]);
    const [fileKey, setFileKey] = useState(0); // 파일 입력칸 초기화용

    function resetForm() {
        setForm(EMPTY_FORM);
        setEditingId(null);
        setPdfFile(null);
        setImageFile(null);
        setRemoveImage(false);
        setCurrentImage(null);
        setShots([]);
        setRemovedShots([]);
        setNewShots([]);
        setFileKey((k) => k + 1);
    }

    function startEdit(p: Project) {
        setEditingId(p.id);
        setForm({
            name: p.name ?? "",
            kind: p.kind ?? "PERSONAL",
            status: p.status ?? "",
            period: p.period ?? "",
            summary: p.summary ?? "",
            description: p.description ?? "",
            myRole: p.myRole ?? "",
            year: p.year ?? "",
            url: p.url ?? "",
            repoUrl: p.repoUrl ?? "",
            stackText: stackToText(p.stack),
        });
        setPdfFile(null);
        setImageFile(null);
        setRemoveImage(false);
        setCurrentImage(projectImageSrc(p));
        setShots(p.images);
        setRemovedShots([]);
        setNewShots([]);
        setFileKey((k) => k + 1);
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function addShots(files: File[]) {
        const tooBig = files.filter((f) => f.size > MAX_IMAGE_BYTES);
        const ok = files.filter((f) => f.size <= MAX_IMAGE_BYTES);
        const room = MAX_SHOTS - (shots.length - removedShots.length) - newShots.length;
        if (tooBig.length > 0) setMsg(`5MB가 넘어 뺐습니다: ${tooBig.map((f) => f.name).join(", ")}`);
        else if (ok.length > room) setMsg(`화면 이미지는 ${MAX_SHOTS}장까지 올릴 수 있어 나머지는 뺐습니다.`);
        setNewShots([...newShots, ...ok.slice(0, Math.max(room, 0)).map((file) => ({ key: crypto.randomUUID(), file, caption: "" }))]);
    }

    /** 지우기로 한 이미지를 먼저 지우고 새 이미지를 순서대로 올린다. 끝난 것은 바로 빼서 다시 저장해도 겹치지 않게 한다 */
    async function saveShots(projectId: number | string) {
        for (const id of removedShots) {
            const res = await fetch(`/api/manage/projects/${projectId}/images/${id}`, { method: "DELETE" });
            if (!res.ok && res.status !== 404) throw new Error(`화면 이미지 삭제 실패 (${res.status})`);
            setShots((prev) => prev.filter((x) => x.id !== id));
            setRemovedShots((prev) => prev.filter((x) => x !== id));
        }
        for (const shot of newShots) {
            const fd = new FormData();
            fd.append("file", shot.file);
            fd.append("caption", shot.caption);
            const res = await fetch(`/api/manage/projects/${projectId}/images`, { method: "POST", body: fd });
            const json = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(`화면 이미지 업로드 실패: ${shot.file.name} (${res.status})${json?.error ? `: ${json.error}` : ""}`);
            setNewShots((prev) => prev.filter((x) => x.key !== shot.key));
        }
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setBusy(true);
        setMsg(null);
        try {
            const payload = {
                name: form.name,
                kind: form.kind,
                status: form.status,
                period: form.period,
                summary: form.summary,
                description: form.description,
                myRole: form.myRole,
                year: form.year,
                url: form.url,
                repoUrl: form.repoUrl,
                stack: parseStack(form.stackText),
            };

            const url = editingId
                ? `/api/manage/projects/${editingId}`
                : `/api/manage/projects`;
            const method = editingId ? "PUT" : "POST";

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(`저장 실패 (${res.status})${json?.error ? `: ${json.error}` : ""}`);

            // 신규 등록 시 반환된 id, 수정이면 기존 id
            const projectId = editingId ?? json.data;
            // 등록 뒤 파일 업로드가 실패해도 다시 저장할 때 새 프로젝트가 또 생기지 않게 수정 상태로 바꾼다
            if (editingId == null && projectId != null) setEditingId(projectId);

            // PDF가 선택되었으면 업로드
            if (pdfFile && projectId != null) {
                const fd = new FormData();
                fd.append("file", pdfFile);
                const up = await fetch(`/api/manage/projects/${projectId}/pdf`, {
                    method: "POST",
                    body: fd,
                });
                if (!up.ok) {
                    const upJson = await up.json().catch(() => ({}));
                    throw new Error(`PDF 업로드 실패 (${up.status})${upJson?.error ? `: ${upJson.error}` : ""}`);
                }
            }

            // 대표 이미지: 새 파일이 있으면 올리고, 삭제를 골랐으면 지운다
            if (imageFile && projectId != null) {
                const fd = new FormData();
                fd.append("file", imageFile);
                const up = await fetch(`/api/manage/projects/${projectId}/image`, { method: "POST", body: fd });
                if (!up.ok) {
                    const upJson = await up.json().catch(() => ({}));
                    throw new Error(`이미지 업로드 실패 (${up.status})${upJson?.error ? `: ${upJson.error}` : ""}`);
                }
            } else if (removeImage && projectId != null) {
                const del = await fetch(`/api/manage/projects/${projectId}/image`, { method: "DELETE" });
                if (!del.ok) throw new Error(`이미지 삭제 실패 (${del.status})`);
            }
            if (projectId != null) await saveShots(projectId);

            setMsg(editingId ? "수정되었습니다." : "등록되었습니다.");
            resetForm();
            router.refresh();
        } catch (err) {
            setMsg(err instanceof Error ? err.message : "오류가 발생했습니다.");
        } finally {
            setBusy(false);
        }
    }

    async function handleDelete(id: number | string) {
        if (!confirm("이 프로젝트와 연결된 한 일, 수치, 첨부 PDF가 함께 삭제됩니다. 삭제할까요?")) return;
        setBusy(true);
        setMsg(null);
        try {
            const res = await fetch(`/api/manage/projects/${id}`, { method: "DELETE" });
            if (!res.ok) throw new Error(`삭제 실패 (${res.status})`);
            setMsg("삭제되었습니다.");
            if (editingId === id) resetForm();
            router.refresh();
        } catch (err) {
            setMsg(err instanceof Error ? err.message : "오류가 발생했습니다.");
        } finally {
            setBusy(false);
        }
    }

    return (
        <section className={`page ${s.wrap}`}>
            <header className={s.head}>
                <h1 className={s.title}>프로젝트 관리</h1>
                <p className={s.sub}>
                    프로젝트의 기본 정보와 기술 스택을 등록·수정·삭제하고 대표 이미지, 화면 이미지, PDF를 첨부합니다.
                    구분을 사이드 프로젝트로 두면 사이드 프로젝트 메뉴에 카드로 나옵니다.
                    한 일, 수치, 트러블슈팅은 DB에서 직접 관리합니다.
                </p>
            </header>

            {msg && <div className={s.msg} role="status">{msg}</div>}

            {/* 등록/수정 폼 */}
            <form className={s.form} onSubmit={handleSubmit}>
                <h2 className={s.formTitle}>{editingId ? "프로젝트 수정" : "새 프로젝트 등록"}</h2>
                <div className={s.grid}>
                    <label className={s.field}>
                        <span>이름 *</span>
                        <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                    </label>
                    <label className={s.field}>
                        <span>연도</span>
                        <input value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} placeholder="2025" />
                    </label>
                </div>

                <div className={s.grid}>
                    <label className={s.field}>
                        <span>구분</span>
                        <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as Kind })}>
                            {KIND_OPTIONS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
                        </select>
                    </label>
                    <label className={s.field}>
                        <span>진행 상태</span>
                        <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                            <option value="">없음</option>
                            {STATUS_VALUES.map((v) => <option key={v} value={v}>{statusLabel(v)}</option>)}
                        </select>
                    </label>
                </div>

                <label className={s.field}>
                    <span>기간</span>
                    <input value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })} placeholder="2025-03 ~ 진행 중" />
                </label>

                <div className={s.grid}>
                    <label className={s.field}>
                        <span>사이트 주소</span>
                        <input type="url" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://" />
                    </label>
                    <label className={s.field}>
                        <span>GitHub 주소</span>
                        <input type="url" value={form.repoUrl} onChange={(e) => setForm({ ...form, repoUrl: e.target.value })} placeholder="https://github.com/" />
                    </label>
                </div>

                <label className={s.field}>
                    <span>요약</span>
                    <input value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
                </label>

                <label className={s.field}>
                    <span>설명</span>
                    <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </label>

                <label className={s.field}>
                    <span>내 역할</span>
                    <textarea rows={2} value={form.myRole} onChange={(e) => setForm({ ...form, myRole: e.target.value })} placeholder="REST API 설계, 배포 자동화 등" />
                </label>

                <div className={s.field}>
                    <label htmlFor="project-image">대표 이미지 (PNG, JPEG, WebP, 최대 5MB, 16:9 권장)</label>
                    {currentImage && !removeImage && !imageFile && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img className={s.imagePreview} src={currentImage} alt="현재 대표 이미지" />
                    )}
                    <input
                        key={`image-${fileKey}`}
                        id="project-image"
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(e) => {
                            const f = e.target.files?.[0] ?? null;
                            if (f && f.size > MAX_IMAGE_BYTES) {
                                setMsg("이미지는 최대 5MB까지 올릴 수 있습니다.");
                                e.target.value = "";
                                setImageFile(null);
                                return;
                            }
                            setImageFile(f);
                            if (f) setRemoveImage(false);
                        }}
                    />
                    {currentImage && !imageFile && (
                        <label className={s.check}>
                            <input type="checkbox" checked={removeImage} onChange={(e) => setRemoveImage(e.target.checked)} />
                            현재 이미지 삭제
                        </label>
                    )}
                </div>

                <div className={s.field}>
                    <label htmlFor="project-shots">화면 이미지 (상세 페이지에 여러 장, 각 5MB, 최대 {MAX_SHOTS}장)</label>
                    {(shots.length > 0 || newShots.length > 0) && (
                        <ul className={s.shots}>
                            {shots.map((shot) => {
                                const removed = removedShots.includes(shot.id);
                                const name = shot.caption || "설명 없음";
                                return (
                                    <li key={shot.id}>
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img className={s.imagePreview} src={galleryImageSrc(shot) ?? undefined} alt="" />
                                        <span className={removed ? s.removed : undefined}>{name}</span>
                                        <label className={s.check}>
                                            <input
                                                type="checkbox"
                                                checked={removed}
                                                onChange={(e) => setRemovedShots(e.target.checked
                                                    ? [...removedShots, shot.id]
                                                    : removedShots.filter((x) => x !== shot.id))}
                                            />
                                            삭제<span className="sr-only">: {name}</span>
                                        </label>
                                    </li>
                                );
                            })}
                            {newShots.map((shot) => (
                                <li key={shot.key}>
                                    <span className={s.shotName}>{shot.file.name}</span>
                                    <input
                                        value={shot.caption}
                                        maxLength={200}
                                        placeholder="이미지 설명"
                                        aria-label={`${shot.file.name} 설명`}
                                        onChange={(e) => setNewShots(newShots.map((x) => x.key === shot.key ? { ...x, caption: e.target.value } : x))}
                                    />
                                    <button
                                        type="button"
                                        className={s.btn}
                                        aria-label={`${shot.file.name} 빼기`}
                                        onClick={() => setNewShots(newShots.filter((x) => x.key !== shot.key))}
                                    >
                                        빼기
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                    <input
                        id="project-shots"
                        type="file"
                        multiple
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(e) => {
                            addShots(Array.from(e.target.files ?? []));
                            e.target.value = ""; // 같은 파일을 다시 고를 수 있게
                        }}
                    />
                    <small className={s.hint}>올린 순서대로 보입니다. 설명은 이미지 아래에 나옵니다.</small>
                </div>

                <label className={s.field}>
                    <span>기술 스택 (한 줄에 하나, 형식: 이름:카테고리번호)</span>
                    <textarea
                        rows={5}
                        value={form.stackText}
                        onChange={(e) => setForm({ ...form, stackText: e.target.value })}
                        placeholder={"SpringBoot:1\nJava:1\nReact:2\nAWS:3\nDatadog:4"}
                    />
                    <small className={s.hint}>1 백엔드, 2 프론트엔드, 3 클라우드·인프라, 4 기타</small>
                </label>

                <label className={s.field}>
                    <span>PDF 첨부 (선택)</span>
                    <input
                        key={`pdf-${fileKey}`}
                        type="file"
                        accept="application/pdf"
                        onChange={(e) => {
                            const f = e.target.files?.[0] ?? null;
                            if (f && f.size > 20 * 1024 * 1024) {
                                setMsg("PDF는 최대 20MB까지 첨부할 수 있습니다.");
                                e.target.value = "";
                                setPdfFile(null);
                                return;
                            }
                            setPdfFile(f);
                        }}
                    />
                </label>

                <div className={s.actions}>
                    <button type="submit" className={s.btnPrimary} disabled={busy}>
                        {busy ? "저장하는 중" : editingId ? "수정 내용 저장" : "프로젝트 등록"}
                    </button>
                    {editingId && (
                        <button type="button" className={s.btn} onClick={resetForm} disabled={busy}>
                            취소
                        </button>
                    )}
                </div>
            </form>

            {/* 목록 */}
            <div className={s.list}>
                <h2 className={s.formTitle}>등록된 프로젝트 ({initialProjects.length})</h2>
                {initialProjects.map((p) => (
                    <div key={p.id} className={s.row}>
                        <div className={s.rowInfo}>
                            <div className={s.rowName}>
                                {p.name}
                                {p.pdfName && <span className={s.pdfBadge}>PDF 첨부됨</span>}
                                {p.imageUrl && <span className={s.pdfBadge}>이미지 있음</span>}
                            </div>
                            <div className={s.rowMeta}>
                                {KIND_LABEL[p.kind ?? ""] ?? "구분 없음"}
                                {statusLabel(p.status) ? ` (${statusLabel(p.status)})` : ""}, {p.period ?? p.year ?? "기간 미입력"}, 기술 {p.stack?.length ?? 0}개
                            </div>
                        </div>
                        <div className={s.rowActions}>
                            <button type="button" className={s.btn} onClick={() => startEdit(p)} disabled={busy} aria-label={`${p.name} 수정`}>수정</button>
                            <button type="button" className={s.btnDanger} onClick={() => handleDelete(p.id)} disabled={busy} aria-label={`${p.name} 삭제`}>삭제</button>
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
}
