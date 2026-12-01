/**
 * TÊN FILE: sync.service.test.ts
 * CÔNG DỤNG: Kiểm thử TDD cho logic Delta Sync 2 chiều trên Server (sync.service.ts):
 *            Push bản ghi mới, giải quyết xung đột Last-Write-Wins (client >= server mới ghi đè),
 *            lan truyền xóa mềm (deletedAt) và Delta Pull (chỉ trả bản ghi updatedAt > lastSyncedAt).
 * PHẠM VI DÙNG: Tầng Server Services (src/server/services/sync.service.ts).
 */
import { describe, expect, it } from "vitest";
import type { SyncCollectionKey, SyncRecordBase } from "@/types/sync";
import { processDeltaSync, type SyncStoreAdapter } from "./sync.service";

/** Kho lưu trữ in-memory giả lập MongoDB theo (userId, collection, id) để test thuần logic sync. */
class InMemorySyncStore implements SyncStoreAdapter {
  private readonly data = new Map<string, SyncRecordBase>();

  private key(userId: string, collection: SyncCollectionKey, id: string): string {
    return `${userId}::${collection}::${id}`;
  }

  seed(userId: string, collection: SyncCollectionKey, record: SyncRecordBase) {
    this.data.set(this.key(userId, collection, record.id), record);
  }

  getRaw(userId: string, collection: SyncCollectionKey, id: string): SyncRecordBase | null {
    return this.data.get(this.key(userId, collection, id)) ?? null;
  }

  async findById(userId: string, collection: SyncCollectionKey, id: string): Promise<SyncRecordBase | null> {
    return this.getRaw(userId, collection, id);
  }

  async upsert(userId: string, collection: SyncCollectionKey, record: SyncRecordBase): Promise<void> {
    this.data.set(this.key(userId, collection, record.id), record);
  }

  async findUpdatedAfter(
    userId: string,
    collection: SyncCollectionKey,
    sinceIso: string | null,
  ): Promise<SyncRecordBase[]> {
    const prefix = `${userId}::${collection}::`;
    const result: SyncRecordBase[] = [];
    for (const [k, rec] of this.data.entries()) {
      if (!k.startsWith(prefix)) continue;
      if (sinceIso === null || rec.updatedAt > sinceIso) {
        result.push(rec);
      }
    }
    return result;
  }
}

const EMPTY_BUNDLE = { decks: [], studySessions: [], mistakes: [], notes: [] };

describe("processDeltaSync (Push + Last-Write-Wins + Soft Delete + Delta Pull)", () => {
  it("Push bản ghi mới thành công và tách biệt dữ liệu giữa các userId", async () => {
    const store = new InMemorySyncStore();
    const res = await processDeltaSync(
      "user-A",
      {
        lastSyncedAt: null,
        push: {
          ...EMPTY_BUNDLE,
          decks: [{ id: "d1", title: "Deck A", updatedAt: "2026-12-01T10:00:00.000Z", deletedAt: null }],
        },
      },
      store,
      "2026-12-01T10:01:00.000Z",
    );

    expect(res.acceptedCounts.decks).toBe(1);
    expect(store.getRaw("user-A", "decks", "d1")).toMatchObject({ title: "Deck A" });
    expect(store.getRaw("user-B", "decks", "d1")).toBeNull();
  });

  it("Last-Write-Wins: bỏ qua bản ghi client cũ hơn server, chấp nhận bản ghi mới hơn hoặc bằng", async () => {
    const store = new InMemorySyncStore();
    store.seed("user-A", "notes", {
      id: "n1",
      content: "Server mới hơn",
      updatedAt: "2026-12-01T12:00:00.000Z",
      deletedAt: null,
    });

    // Client gửi bản cũ hơn -> bị từ chối ghi đè
    const stale = await processDeltaSync(
      "user-A",
      {
        lastSyncedAt: "2026-12-01T11:00:00.000Z",
        push: {
          ...EMPTY_BUNDLE,
          notes: [{ id: "n1", content: "Client cũ", updatedAt: "2026-12-01T11:30:00.000Z", deletedAt: null }],
        },
      },
      store,
      "2026-12-01T12:05:00.000Z",
    );
    expect(stale.acceptedCounts.notes).toBe(0);
    expect(store.getRaw("user-A", "notes", "n1")).toMatchObject({ content: "Server mới hơn" });
    // Delta Pull phải trả bản mới hơn của server về cho client
    expect(stale.changes.notes).toHaveLength(1);
    expect(stale.changes.notes[0]).toMatchObject({ content: "Server mới hơn" });

    // Client gửi bản mới hơn -> được ghi đè
    const newer = await processDeltaSync(
      "user-A",
      {
        lastSyncedAt: "2026-12-01T12:05:00.000Z",
        push: {
          ...EMPTY_BUNDLE,
          notes: [{ id: "n1", content: "Client mới nhất", updatedAt: "2026-12-01T12:10:00.000Z", deletedAt: null }],
        },
      },
      store,
      "2026-12-01T12:11:00.000Z",
    );
    expect(newer.acceptedCounts.notes).toBe(1);
    expect(store.getRaw("user-A", "notes", "n1")).toMatchObject({ content: "Client mới nhất" });
  });

  it("Soft Delete: lan truyền bản ghi có deletedAt !== null qua Delta Pull sang máy khác", async () => {
    const store = new InMemorySyncStore();
    store.seed("user-A", "decks", {
      id: "d1",
      title: "Sắp xóa",
      updatedAt: "2026-12-01T10:00:00.000Z",
      deletedAt: null,
    });

    // Máy 1 đẩy thao tác xóa mềm
    await processDeltaSync(
      "user-A",
      {
        lastSyncedAt: "2026-12-01T10:00:00.000Z",
        push: {
          ...EMPTY_BUNDLE,
          decks: [
            {
              id: "d1",
              title: "Sắp xóa",
              updatedAt: "2026-12-01T10:30:00.000Z",
              deletedAt: "2026-12-01T10:30:00.000Z",
            },
          ],
        },
      },
      store,
      "2026-12-01T10:31:00.000Z",
    );

    // Máy 2 kéo Delta Pull với mốc 10:00 -> nhận được bản ghi tombstone đã xóa
    const pullDevice2 = await processDeltaSync(
      "user-A",
      { lastSyncedAt: "2026-12-01T10:00:00.000Z", push: EMPTY_BUNDLE },
      store,
      "2026-12-01T10:35:00.000Z",
    );
    expect(pullDevice2.changes.decks).toHaveLength(1);
    expect(pullDevice2.changes.decks[0].deletedAt).toBe("2026-12-01T10:30:00.000Z");
  });

  it("Delta Pull: chỉ trả về bản ghi có updatedAt > lastSyncedAt", async () => {
    const store = new InMemorySyncStore();
    store.seed("user-A", "mistakes", { id: "m1", updatedAt: "2026-12-01T08:00:00.000Z", deletedAt: null });
    store.seed("user-A", "mistakes", { id: "m2", updatedAt: "2026-12-01T12:00:00.000Z", deletedAt: null });

    const res = await processDeltaSync(
      "user-A",
      { lastSyncedAt: "2026-12-01T10:00:00.000Z", push: EMPTY_BUNDLE },
      store,
      "2026-12-01T12:05:00.000Z",
    );
    expect(res.changes.mistakes.map((m) => m.id)).toEqual(["m2"]);
  });
});
