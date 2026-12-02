/**
 * TÊN FILE: sync.service.ts (Client Sync Engine)
 * CÔNG DỤNG: Tầng đồng bộ 2 chiều phía Client giữa IndexedDB (Dexie.js) và `/api/sync` (MongoDB Atlas),
 *            kèm kiểm tra `/api/health`, `/api/auth/session` và chia sẻ bộ đề `/api/decks/share`.
 * PHẠM VI DÙNG: Custom Hook `useCloudSync.ts` và trang `/quiz/[shareCode]`.
 */
import type { Deck, LocalDeck } from "@/types/deck";
import type { LocalMistake, Mistake } from "@/types/mistake";
import type { LocalNote, Note } from "@/types/note";
import type { LocalStudySession, StudySession } from "@/types/session";
import type { SyncRecordBase, SyncResponseData } from "@/types/sync";
import { getQuizDb, type QuizMasteryDB } from "./dexie.db";
import { invalidateStorageCache } from "./index";

export interface CloudHealthInfo {
  mode: "cloud" | "local-only";
  mongodbConfigured: boolean;
  mongodbConnected: boolean;
  authConfigured: boolean;
}

export interface AuthUserInfo {
  id?: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
}

function stripSync<T extends { syncStatus: string }>(row: T): SyncRecordBase {
  const { syncStatus: _omit, ...rest } = row;
  void _omit;
  return rest as unknown as SyncRecordBase;
}

/** Kiểm tra trạng thái Cloud Sync & MongoDB của máy chủ qua `/api/health`. */
export async function fetchCloudHealth(): Promise<CloudHealthInfo> {
  const res = await fetch("/api/health", { cache: "no-store" });
  if (!res.ok) {
    return { mode: "local-only", mongodbConfigured: false, mongodbConnected: false, authConfigured: false };
  }
  const json = (await res.json()) as { data?: CloudHealthInfo };
  return (
    json.data ?? {
      mode: "local-only",
      mongodbConfigured: false,
      mongodbConnected: false,
      authConfigured: false,
    }
  );
}

/** Lấy thông tin tài khoản Google đang đăng nhập (nếu có) từ Auth.js `/api/auth/session`. */
export async function fetchAuthUser(): Promise<AuthUserInfo | null> {
  const res = await fetch("/api/auth/session", { cache: "no-store" });
  if (!res.ok) return null;
  const json = (await res.json()) as { user?: AuthUserInfo } | null;
  return json?.user?.email ? json.user : null;
}

/** Tải bộ đề công khai theo mã chia sẻ `shareCode`. */
export async function fetchSharedDeckByCode(shareCode: string): Promise<Deck> {
  const res = await fetch(`/api/decks/share?code=${encodeURIComponent(shareCode)}`, { cache: "no-store" });
  const json = (await res.json()) as { success?: boolean; message?: string; data?: Deck };
  if (!res.ok || !json.success || !json.data) {
    throw new Error(json.message || "Không tìm thấy bộ đề chia sẻ.");
  }
  return json.data;
}

/**
 * Thực hiện 1 chu kỳ Delta Sync 2 chiều:
 * 1. Gom bản ghi `syncStatus === 'pending'` ở cả 4 bảng local + `lastSyncedAt` trong `syncMeta`.
 * 2. Gửi `POST /api/sync`.
 * 3. Merge thay đổi từ Server về IndexedDB theo Last-Write-Wins, đánh dấu `synced` và cập nhật `lastSyncedAt`.
 * @param db Instance IndexedDB (mặc định singleton).
 * @returns Dữ liệu phản hồi từ server.
 */
export async function syncWithCloud(db: QuizMasteryDB = getQuizDb()): Promise<SyncResponseData> {
  const [meta, pendingDecks, pendingSessions, pendingMistakes, pendingNotes] = await Promise.all([
    db.syncMeta.get("global"),
    db.decks.where("syncStatus").equals("pending").toArray(),
    db.studySessions.where("syncStatus").equals("pending").toArray(),
    db.mistakes.where("syncStatus").equals("pending").toArray(),
    db.notes.where("syncStatus").equals("pending").toArray(),
  ]);

  const res = await fetch("/api/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      lastSyncedAt: meta?.lastSyncedAt ?? null,
      push: {
        decks: pendingDecks.map(stripSync),
        studySessions: pendingSessions.map(stripSync),
        mistakes: pendingMistakes.map(stripSync),
        notes: pendingNotes.map(stripSync),
      },
    }),
  });

  const envelope = (await res.json()) as { success?: boolean; message?: string; data?: SyncResponseData };
  if (!res.ok || !envelope.success || !envelope.data) {
    throw new Error(envelope.message || "Đồng bộ thất bại.");
  }

  const { serverTime, changes } = envelope.data;

  await db.transaction("rw", [db.decks, db.studySessions, db.mistakes, db.notes, db.syncMeta], async () => {
    // Đánh dấu các bản ghi vừa push là synced (nếu local chưa kịp thay đổi mới hơn)
    for (const row of pendingDecks) {
      const latest = await db.decks.get(row.id);
      if (latest && latest.updatedAt === row.updatedAt) {
        await db.decks.put({ ...latest, syncStatus: "synced" });
      }
    }
    for (const row of pendingSessions) {
      const latest = await db.studySessions.get(row.id);
      if (latest && latest.updatedAt === row.updatedAt) {
        await db.studySessions.put({ ...latest, syncStatus: "synced" });
      }
    }
    for (const row of pendingMistakes) {
      const latest = await db.mistakes.get(row.id);
      if (latest && latest.updatedAt === row.updatedAt) {
        await db.mistakes.put({ ...latest, syncStatus: "synced" });
      }
    }
    for (const row of pendingNotes) {
      const latest = await db.notes.get(row.id);
      if (latest && latest.updatedAt === row.updatedAt) {
        await db.notes.put({ ...latest, syncStatus: "synced" });
      }
    }

    // Merge Delta Pull từ server theo Last-Write-Wins
    for (const remote of changes.decks) {
      const local = await db.decks.get(remote.id);
      if (!local || remote.updatedAt >= local.updatedAt) {
        await db.decks.put({ ...(remote as unknown as Deck), syncStatus: "synced" } as LocalDeck);
      }
    }
    for (const remote of changes.studySessions) {
      const local = await db.studySessions.get(remote.id);
      if (!local || remote.updatedAt >= local.updatedAt) {
        await db.studySessions.put({
          ...(remote as unknown as StudySession),
          syncStatus: "synced",
        } as LocalStudySession);
      }
    }
    for (const remote of changes.mistakes) {
      const local = await db.mistakes.get(remote.id);
      if (!local || remote.updatedAt >= local.updatedAt) {
        await db.mistakes.put({ ...(remote as unknown as Mistake), syncStatus: "synced" } as LocalMistake);
      }
    }
    for (const remote of changes.notes) {
      const local = await db.notes.get(remote.id);
      if (!local || remote.updatedAt >= local.updatedAt) {
        await db.notes.put({ ...(remote as unknown as Note), syncStatus: "synced" } as LocalNote);
      }
    }

    await db.syncMeta.put({
      key: "global",
      lastSyncedAt: serverTime,
      lastUserId: meta?.lastUserId ?? null,
    });
  });

  invalidateStorageCache();

  return envelope.data;
}
