/**
 * TÊN FILE: share.service.ts
 * CÔNG DỤNG: Nghiệp vụ chia sẻ bộ đề công khai qua mã ngắn (`shareCode`) lưu trên MongoDB Atlas.
 * PHẠM VI DÙNG: Route Handler `src/app/api/decks/share/route.ts`.
 */
import crypto from "node:crypto";
import type { Deck } from "@/types/deck";
import { connectToDatabase } from "../config/db";
import { DeckModel } from "../models";
import { AppError } from "../utils/app-error";

function generateShareCode(): string {
  return crypto.randomBytes(4).toString("hex");
}

/**
 * Công khai bộ đề và cấp mã chia sẻ ngắn (`shareCode`).
 * @param userId Định danh người sở hữu.
 * @param deck Bộ đề cần chia sẻ.
 * @returns Mã shareCode và đường dẫn tương đối `/quiz/${shareCode}`.
 */
export async function shareDeckToCloud(
  userId: string,
  deck: Deck,
): Promise<{ shareCode: string; sharePath: string }> {
  const conn = await connectToDatabase();
  if (!conn) {
    throw new AppError(503, "CLOUD_NOT_CONFIGURED", "Chưa cấu hình MONGODB_URI để chia sẻ bộ đề qua Cloud.");
  }

  const existing = await DeckModel.findOne({ userId, id: deck.id }, { shareCode: 1 }).lean();
  const shareCode =
    typeof existing?.shareCode === "string" && existing.shareCode.length > 0
      ? existing.shareCode
      : generateShareCode();

  await DeckModel.updateOne(
    { userId, id: deck.id },
    {
      $set: {
        ...deck,
        userId,
        isPublic: true,
        shareCode,
        updatedAt: new Date().toISOString(),
      },
    },
    { upsert: true },
  );

  return { shareCode, sharePath: `/quiz/${shareCode}` };
}

/**
 * Lấy bộ đề công khai theo mã chia sẻ `shareCode`.
 * @param shareCode Mã ngắn từ URL `/quiz/[shareCode]`.
 * @returns Bản ghi Deck công khai (đã ẩn userId & _id).
 */
export async function getSharedDeckByCode(shareCode: string): Promise<Deck> {
  const conn = await connectToDatabase();
  if (!conn) {
    throw new AppError(503, "CLOUD_NOT_CONFIGURED", "Máy chủ chưa cấu hình MONGODB_URI.");
  }

  const doc = await DeckModel.findOne(
    { shareCode: shareCode.trim(), isPublic: true, deletedAt: null },
    { _id: 0, userId: 0 },
  ).lean();

  if (!doc) {
    throw new AppError(404, "SHARE_NOT_FOUND", "Không tìm thấy bộ đề chia sẻ hoặc liên kết đã bị tắt.");
  }

  return doc as unknown as Deck;
}
