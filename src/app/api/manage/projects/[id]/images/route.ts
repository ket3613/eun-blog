import { NextRequest } from "next/server";
import { isValidId } from "@/lib/adminAuth";
import { badRequest, forwardToBackend, requireAuth, unauthorized } from "@/lib/server/backendProxy";
import { assertImage, MAX_IMAGE_BYTES, parseCaption } from "@/lib/server/validate";

type Ctx = { params: Promise<{ id: string }> };

// 상세 페이지 화면 이미지 추가 (한 번에 한 장, 검증 후 파일과 설명만 백엔드로 전달)
export async function POST(req: NextRequest, { params }: Ctx) {
    if (!(await requireAuth())) return unauthorized();
    const { id } = await params;
    if (!isValidId(id)) return badRequest("invalid id");

    // multipart 파싱 전에 선언된 크기로 1차 차단
    const declared = Number(req.headers.get("content-length") ?? 0);
    if (declared > MAX_IMAGE_BYTES + 64 * 1024) return badRequest("file: 최대 5MB");

    const fd = new FormData();
    try {
        const form = await req.formData();
        const file = await assertImage(form.get("file"));
        fd.append("file", file, file.name);
        const caption = parseCaption(form.get("caption"));
        if (caption) fd.append("caption", caption);
    } catch (e) {
        return badRequest((e as Error).message);
    }
    return forwardToBackend(`/api/projects/${id}/images`, { method: "POST", body: fd });
}
