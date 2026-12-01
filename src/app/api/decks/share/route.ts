/**
 * TÊN FILE: route.ts (/api/decks/share)
 * CÔNG DỤNG: API chia sẻ bộ đề qua link ngắn (`/quiz/[shareCode]`):
 *            - POST: Công khai bộ đề của người dùng đã đăng nhập và trả về shareCode.
 *            - GET:  Truy vấn bộ đề công khai theo `?code=...`.
 * PHẠM VI DÙNG: Trang `/library` và trang nhận bộ đề chia sẻ `/quiz/[shareCode]`.
 */
import type { NextRequest } from "next/server";
import { z } from "zod";
import { handleApiError, okResponse, requireAuthUserId } from "@/server/middlewares/route-handler";
import { getSharedDeckByCode, shareDeckToCloud } from "@/server/services/share.service";
import { AppError } from "@/server/utils/app-error";
import type { Deck } from "@/types/deck";

const shareDeckBodySchema = z
  .object({
    id: z.string().min(1),
    schemaVersion: z.string().min(1),
    title: z.string().min(1),
    questions: z.array(z.unknown()).min(1),
  })
  .passthrough();

export async function GET(req: NextRequest) {
  try {
    const code = req.nextUrl.searchParams.get("code")?.trim() ?? "";
    if (!code) {
      throw new AppError(400, "MISSING_CODE", "Thiếu mã chia sẻ bộ đề (?code=...).");
    }
    const deck = await getSharedDeckByCode(code);
    return okResponse(deck, "Tải bộ đề chia sẻ thành công");
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const userId = await requireAuthUserId();
    const rawBody: unknown = await req.json();
    const parsed = shareDeckBodySchema.parse(rawBody);
    const result = await shareDeckToCloud(userId, parsed as unknown as Deck);
    return okResponse(result, "Đã tạo liên kết chia sẻ bộ đề", undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
