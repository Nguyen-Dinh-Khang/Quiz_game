/**
 * TÊN FILE: sync.ts
 * CÔNG DỤNG: Hợp đồng kiểu dữ liệu & Zod schema cho gói đồng bộ Delta Sync 2 chiều (`POST /api/sync`)
 *            dùng chung giữa Client (storage/sync.service.ts) và Server (app/api/sync/route.ts).
 * PHẠM VI DÙNG: Tầng Types, Client Sync Engine và API `/api/sync`.
 */
import { z } from "zod";

const syncRecordBaseSchema = z
  .object({
    id: z.string().min(1),
    updatedAt: z.string().min(1),
    deletedAt: z.string().nullable(),
  })
  .passthrough();

export const syncRequestSchema = z.object({
  lastSyncedAt: z.string().nullable(),
  push: z.object({
    decks: z.array(syncRecordBaseSchema),
    studySessions: z.array(syncRecordBaseSchema),
    mistakes: z.array(syncRecordBaseSchema),
    notes: z.array(syncRecordBaseSchema),
  }),
});

export type SyncRecordBase = z.infer<typeof syncRecordBaseSchema>;
export type SyncCollectionKey = "decks" | "studySessions" | "mistakes" | "notes";

export interface SyncBundle {
  decks: SyncRecordBase[];
  studySessions: SyncRecordBase[];
  mistakes: SyncRecordBase[];
  notes: SyncRecordBase[];
}

export interface SyncRequestPayload {
  lastSyncedAt: string | null;
  push: SyncBundle;
}

export interface SyncResponseData {
  serverTime: string;
  acceptedCounts: Record<SyncCollectionKey, number>;
  changes: SyncBundle;
}
