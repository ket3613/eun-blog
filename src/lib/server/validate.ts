// 관리 API 입력 검증 (외부 라이브러리 없이 필요한 범위만)

export const PROJECT_KINDS = ["WORK", "PERSONAL", "SIDE"] as const;
export const PROJECT_STATUSES = ["IN_PROGRESS", "RUNNING", "DONE", "PAUSED"] as const;

export type ProjectInput = {
    name: string;
    kind?: (typeof PROJECT_KINDS)[number]; // 없으면 수정 시 기존 값 유지, 등록 시 PERSONAL
    status: (typeof PROJECT_STATUSES)[number] | ""; // "" 이면 상태 없음
    period: string;
    summary: string;
    description: string;
    myRole: string;
    year: string;
    url: string;
    repoUrl: string;
    stack: { stackName: string; category: number }[];
};

const LIMITS = { name: 200, period: 50, summary: 500, description: 5000, myRole: 2000, year: 20, url: 300 } as const;
export const MAX_JSON_BYTES = 64 * 1024;
export const MAX_PDF_BYTES = 20 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function str(v: unknown, max: number, field: string): string {
    if (v == null) return "";
    if (typeof v !== "string") throw new Error(`${field}: 문자열이어야 합니다`);
    const s = v.trim();
    if (s.length > max) throw new Error(`${field}: 최대 ${max}자`);
    return s;
}

/** 비어 있거나 https:// 주소. 그 밖의 값(javascript: 등)은 거부 */
function httpsUrl(v: unknown, field: string): string {
    const s = str(v, LIMITS.url, field);
    if (!s) return "";
    try {
        if (new URL(s).protocol === "https:") return s;
    } catch {
        /* 아래에서 거부 */
    }
    throw new Error(`${field}: https:// 로 시작하는 주소만 허용`);
}

/** 허용된 필드만 추려서 반환. 잘못된 입력이면 Error 를 던진다. */
export function parseProjectInput(raw: unknown): ProjectInput {
    if (!raw || typeof raw !== "object") throw new Error("잘못된 요청 형식");
    const o = raw as Record<string, unknown>;

    const name = str(o.name, LIMITS.name, "name");
    if (!name) throw new Error("name: 필수 항목");

    const kind = str(o.kind, 10, "kind");
    if (kind && !(PROJECT_KINDS as readonly string[]).includes(kind)) throw new Error("kind: WORK, PERSONAL, SIDE 중 하나");
    const status = str(o.status, 20, "status");
    if (status && !(PROJECT_STATUSES as readonly string[]).includes(status)) {
        throw new Error("status: IN_PROGRESS, RUNNING, DONE, PAUSED 중 하나");
    }

    if (o.stack != null && !Array.isArray(o.stack)) throw new Error("stack: 배열이어야 합니다");
    const stackRaw = (o.stack as unknown[] | undefined) ?? [];
    if (stackRaw.length > 50) throw new Error("stack: 최대 50개");
    const stack = stackRaw.map((t, i) => {
        const r = (t ?? {}) as Record<string, unknown>;
        const stackName = str(r.stackName, 50, `stack[${i}].stackName`);
        const category = Number(r.category);
        if (!stackName) throw new Error(`stack[${i}].stackName: 필수 항목`);
        if (!Number.isInteger(category) || category < 1 || category > 99) throw new Error(`stack[${i}].category: 정수`);
        return { stackName, category };
    });

    return {
        name,
        kind: (kind || undefined) as ProjectInput["kind"],
        status: status as ProjectInput["status"],
        period: str(o.period, LIMITS.period, "period"),
        summary: str(o.summary, LIMITS.summary, "summary"),
        description: str(o.description, LIMITS.description, "description"),
        myRole: str(o.myRole, LIMITS.myRole, "myRole"),
        year: str(o.year, LIMITS.year, "year"),
        url: httpsUrl(o.url, "url"),
        repoUrl: httpsUrl(o.repoUrl, "repoUrl"),
        stack,
    };
}

/** 화면 이미지 설명 (선택) */
export function parseCaption(v: unknown): string {
    return str(v, 200, "caption");
}

/** 요청 본문을 크기 제한과 함께 JSON 으로 읽는다. */
export async function readJson(req: Request): Promise<unknown> {
    const text = await req.text();
    if (text.length > MAX_JSON_BYTES) throw new Error("요청 본문이 너무 큽니다");
    try {
        return JSON.parse(text);
    } catch {
        throw new Error("JSON 형식이 아닙니다");
    }
}

/** 업로드 파일이 실제 PDF 인지(크기·MIME·매직 바이트) 확인 */
export async function assertPdf(file: unknown): Promise<File> {
    if (!(file instanceof File)) throw new Error("file: PDF 파일이 필요합니다");
    if (file.size === 0) throw new Error("file: 빈 파일");
    if (file.size > MAX_PDF_BYTES) throw new Error("file: 최대 20MB");
    if (file.type && file.type !== "application/pdf") throw new Error("file: PDF 형식만 허용");
    const head = new Uint8Array(await file.slice(0, 5).arrayBuffer());
    if (String.fromCharCode(...head) !== "%PDF-") throw new Error("file: 올바른 PDF 가 아닙니다");
    return file;
}

/** 업로드 이미지가 PNG·JPEG·WebP 인지(크기·확장자·매직 바이트) 확인. API 서버도 한 번 더 확인한다 */
export async function assertImage(file: unknown): Promise<File> {
    if (!(file instanceof File)) throw new Error("file: 이미지 파일이 필요합니다");
    if (file.size === 0) throw new Error("file: 빈 파일");
    if (file.size > MAX_IMAGE_BYTES) throw new Error("file: 최대 5MB");
    const h = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const ascii = (from: number, to: number) => String.fromCharCode(...h.slice(from, to));
    const byBytes =
        h[0] === 0x89 && ascii(1, 4) === "PNG" ? "png"
        : h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff ? "jpg"
        : ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP" ? "webp"
        : null;
    const ext = file.name.toLowerCase().split(".").pop();
    const byName = ext === "png" ? "png" : ext === "jpg" || ext === "jpeg" ? "jpg" : ext === "webp" ? "webp" : null;
    if (!byBytes || byBytes !== byName) throw new Error("file: PNG, JPEG, WebP 이미지만 올릴 수 있습니다");
    return file;
}
