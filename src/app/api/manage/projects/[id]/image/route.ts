import { NextRequest } from "next/server";
import { isValidId } from "@/lib/adminAuth";
import { badRequest, forwardToBackend, requireAuth, unauthorized } from "@/lib/server/backendProxy";
import { assertImage, MAX_IMAGE_BYTES } from "@/lib/server/validate";

type Ctx = { params: Promise<{ id: string }> };

// 대표 이미지 업로드 (검증 후 파일만 백엔드로 전달)
export async function POST(req: NextRequest, { params }: Ctx) {
    if (!(await requireAuth())) return unauthorized();
    const { id } = await params;
    if (!isValidId(id)) return badRequest("invalid id");

    // multipart 파싱 전에 선언된 크기로 1차 차단
    const declared = Number(req.headers.get("content-length") ?? 0);
    if (declared > MAX_IMAGE_BYTES + 64 * 1024) return badRequest("file: 최대 5MB");

    let file: File;
    try {
        file = await assertImage((await req.formData()).get("file"));
    } catch (e) {
        return badRequest((e as Error).message);
    }

    const fd = new FormData();
    fd.append("file", file, file.name);
    return forwardToBackend(`/api/projects/${id}/image`, { method: "POST", body: fd });
}

// 대표 이미지 삭제
export async function DELETE(_req: NextRequest, { params }: Ctx) {
    if (!(await requireAuth())) return unauthorized();
    const { id } = await params;
    if (!isValidId(id)) return badRequest("invalid id");
    return forwardToBackend(`/api/projects/${id}/image`, { method: "DELETE" });
}
