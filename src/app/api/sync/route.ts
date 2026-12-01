/**
 * TÊN FILE: route.ts (/api/sync)
 * CÔNG DỤNG: Endpoint đồng bộ Delta Sync 2 chiều (`POST /api/sync`): kiểm tra session Google OAuth,
 *            validate body bằng Zod và ủy quyền xử lý cho `sync.service.ts`.
 * PHẠM VI DÙNG: Client Sync Engine (`src/storage/sync.service.ts`).
 */
import type { NextRequest } from "next/server";
import { handleApiError, okResponse, requireAuthUserId } from "@/server/middlewares/route-handler";
import { runCloudDeltaSync } from "@/server/services/sync.service";
import { syncRequestSchema } from "@/types/sync";

export async function POST(req: NextRequest) {
  try {
    const userId = await requireAuthUserId();
    const rawBody: unknown = await req.json();
    const payload = syncRequestSchema.parse(rawBody);
    const result = await runCloudDeltaSync(userId, payload);
    return okResponse(result, "Đồng bộ dữ liệu thành công");
  } catch (err) {
    return handleApiError(err);
  }
}
