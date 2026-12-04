/**
 * TÊN FILE: sync.service.ts
 * CÔNG DỤNG: Nghiệp vụ Delta Sync 2 chiều phía Server: xử lý Push (Conflict Resolution = Last-Write-Wins),
 *            lan truyền Soft Delete (`deletedAt`), và Delta Pull (`updatedAt > lastSyncedAt`).
 *            Không phụ thuộc NextRequest/NextResponse để dễ kiểm thử độc lập.
 * PHẠM VI DÙNG: Route Handler `src/app/api/sync/route.ts` và unit test `sync.service.test.ts`.
 */
import type { Model } from "mongoose";
import type {
  SyncBundle,
  SyncCollectionKey,
  SyncRecordBase,
  SyncRequestPayload,
  SyncResponseData,
} from "@/types/sync";
import { connectToDatabase } from "../config/db";
import { DeckModel, MistakeModel, NoteModel, StudySessionModel, type MongoSyncDoc } from "../models";
import { AppError } from "../utils/app-error";

export interface SyncStoreAdapter {
  findById(userId: string, collection: SyncCollectionKey, id: string): Promise<SyncRecordBase | null>;
  upsert(userId: string, collection: SyncCollectionKey, record: SyncRecordBase): Promise<void>;
  findUpdatedAfter(
    userId: string,
    collection: SyncCollectionKey,
    sinceIso: string | null,
  ): Promise<SyncRecordBase[]>;
}

const COLLECTIONS: SyncCollectionKey[] = ["decks", "studySessions", "mistakes", "notes"];

function sanitizeClientRecord(record: SyncRecordBase): SyncRecordBase {
  // Loại bỏ các trường nội bộ nếu client vô tình gửi lên
  const { _id: _omitId, userId: _omitUser, syncStatus: _omitSync, ...clean } = record as Record<string, unknown>;
  void _omitId;
  void _omitUser;
  void _omitSync;
  return clean as SyncRecordBase;
}

/**
 * Xử lý gói đồng bộ Delta Sync 2 chiều cho 1 người dùng xác thực.
 * @param userId Định danh người dùng lấy từ session server (không lấy từ body).
 * @param payload Gói Push + mốc lastSyncedAt từ client.
 * @param store Adapter lưu trữ (MongoDB hoặc in-memory khi test).
 * @param serverTime Mốc thời gian server ISO.
 * @returns Kết quả đồng bộ gồm serverTime, số bản ghi được chấp nhận và Delta Pull changes.
 */
export async function processDeltaSync(
  userId: string,
  payload: SyncRequestPayload,
  store: SyncStoreAdapter,
  serverTime = new Date().toISOString(),
): Promise<SyncResponseData> {
  if (!userId.trim()) {
    throw new AppError(401, "UNAUTHORIZED", "Thiếu định danh người dùng hợp lệ.");
  }

  const acceptedCounts: Record<SyncCollectionKey, number> = {
    decks: 0,
    studySessions: 0,
    mistakes: 0,
    notes: 0,
  };

  // Bước 1: Xử lý Push theo Last-Write-Wins (client.updatedAt >= server.updatedAt)
  for (const collection of COLLECTIONS) {
    const incomingList = payload.push[collection] ?? [];
    for (const rawRecord of incomingList) {
      const cleanRecord = sanitizeClientRecord(rawRecord);
      const existing = await store.findById(userId, collection, cleanRecord.id);
      if (!existing || cleanRecord.updatedAt >= existing.updatedAt) {
        await store.upsert(userId, collection, cleanRecord);
        acceptedCounts[collection] += 1;
      }
    }
  }

  // Bước 2: Xử lý Delta Pull (lấy toàn bộ bản ghi updatedAt > lastSyncedAt, bao gồm cả deletedAt !== null)
  const [decks, studySessions, mistakes, notes] = await Promise.all(
    COLLECTIONS.map((col) => store.findUpdatedAfter(userId, col, payload.lastSyncedAt)),
  );

  const changes: SyncBundle = { decks, studySessions, mistakes, notes };
  return { serverTime, acceptedCounts, changes };
}

const MODEL_MAP: Record<SyncCollectionKey, Model<MongoSyncDoc>> = {
  decks: DeckModel,
  studySessions: StudySessionModel,
  mistakes: MistakeModel,
  notes: NoteModel,
};

/** Adapter nối SyncService với MongoDB Atlas qua Mongoose (.lean() + projection an toàn). */
export class MongooseSyncStore implements SyncStoreAdapter {
  async findById(userId: string, collection: SyncCollectionKey, id: string): Promise<SyncRecordBase | null> {
    const doc = await MODEL_MAP[collection].findOne({ userId, id }, { _id: 0, userId: 0 }).lean();
    return (doc as SyncRecordBase | null) ?? null;
  }

  async upsert(userId: string, collection: SyncCollectionKey, record: SyncRecordBase): Promise<void> {
    await MODEL_MAP[collection].updateOne(
      { userId, id: record.id },
      { $set: { ...record, userId } },
      { upsert: true },
    );
  }

  async findUpdatedAfter(
    userId: string,
    collection: SyncCollectionKey,
    sinceIso: string | null,
  ): Promise<SyncRecordBase[]> {
    const filter: Record<string, unknown> = { userId };
    if (sinceIso) {
      filter.updatedAt = { $gt: sinceIso };
    }
    const docs = await MODEL_MAP[collection].find(filter, { _id: 0, userId: 0 }).lean();
    return docs as SyncRecordBase[];
  }
}

let shareCodeIndexChecked = false;

/**
 * Kiểm tra và nâng cấp index `shareCode_1` từ `sparse: true` sang `partialFilterExpression`
 * (chỉ kiểm tra duy nhất khi `shareCode` là chuỗi) để không báo lỗi trùng khóa với `shareCode: null`.
 */
async function ensureShareCodePartialIndex(): Promise<void> {
  if (shareCodeIndexChecked) return;
  try {
    const indexes = await DeckModel.collection.indexes();
    const legacyShareIndex = indexes.find(
      (idx) => idx.name === "shareCode_1" && !idx.partialFilterExpression,
    );
    if (legacyShareIndex) {
      await DeckModel.collection.dropIndex("shareCode_1");
      await DeckModel.collection.createIndex(
        { shareCode: 1 },
        { unique: true, partialFilterExpression: { shareCode: { $type: "string" } } },
      );
    }
    shareCodeIndexChecked = true;
  } catch {
    // Bỏ qua nếu collection `decks` chưa tồn tại lần đầu (Mongoose sẽ tự tạo index mới khi ghi)
  }
}

/** Chạy Delta Sync trên MongoDB Atlas thực tế. */
export async function runCloudDeltaSync(
  userId: string,
  payload: SyncRequestPayload,
): Promise<SyncResponseData> {
  const conn = await connectToDatabase();
  if (!conn) {
    throw new AppError(503, "CLOUD_NOT_CONFIGURED", "Máy chủ chưa cấu hình MONGODB_URI (đang chạy Local-only).");
  }
  await ensureShareCodePartialIndex();
  return processDeltaSync(userId, payload, new MongooseSyncStore());
}
