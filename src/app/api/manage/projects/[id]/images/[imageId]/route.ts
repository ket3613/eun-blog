import { NextRequest } from "next/server";
import { isValidId } from "@/lib/adminAuth";
import { badRequest, forwardToBackend, requireAuth, unauthorized } from "@/lib/server/backendProxy";

type Ctx = { params: Promise<{ id: string; imageId: string }> };

// 상세 페이지 화면 이미지 삭제
export async function DELETE(_req: NextRequest, { params }: Ctx) {
    if (!(await requireAuth())) return unauthorized();
    const { id, imageId } = await params;
    if (!isValidId(id) || !isValidId(imageId)) return badRequest("invalid id");
    return forwardToBackend(`/api/projects/${id}/images/${imageId}`, { method: "DELETE" });
}
