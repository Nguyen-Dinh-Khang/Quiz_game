/**
 * TÊN FILE: useCloudSync.ts
 * CÔNG DỤNG: Custom Hook quản lý trạng thái kết nối mạng, trạng thái Cloud Sync (`/api/health`),
 *            tài khoản Google OAuth (`/api/auth/session`) và tự động đồng bộ Delta Sync khi có mạng.
 * PHẠM VI DÙNG: SyncStatusBadge (Sidebar) và trang Cài đặt (/settings).
 */
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchAuthUser,
  fetchCloudHealth,
  syncWithCloud,
  type AuthUserInfo,
  type CloudHealthInfo,
} from "@/storage/sync.service";

export type SyncUiStatus = "local-only" | "offline" | "idle" | "syncing" | "synced" | "error";

/**
 * Hook theo dõi trạng thái đồng bộ đám mây và cung cấp hàm triggerSync.
 * @returns Trạng thái health, user, status, lastSyncedAt và hàm triggerSync.
 */
export function useCloudSync() {
  const [health, setHealth] = useState<CloudHealthInfo | null>(null);
  const [user, setUser] = useState<AuthUserInfo | null>(null);
  const [status, setStatus] = useState<SyncUiStatus>("local-only");
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const triggerSync = useCallback(async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setStatus("offline");
      return;
    }
    setStatus("syncing");
    setSyncError(null);
    try {
      const res = await syncWithCloud();
      setLastSyncedAt(res.serverTime);
      setStatus("synced");
    } catch (err) {
      setStatus("error");
      setSyncError(err instanceof Error ? err.message : "Đồng bộ thất bại.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        if (!cancelled) setStatus("offline");
        return;
      }
      try {
        const [h, u] = await Promise.all([fetchCloudHealth(), fetchAuthUser()]);
        if (cancelled) return;
        setHealth(h);
        setUser(u);
        if (h.mode !== "cloud") {
          setStatus("local-only");
        } else if (u) {
          setStatus("idle");
        } else {
          setStatus("local-only");
        }
      } catch {
        if (!cancelled) setStatus("local-only");
      }
    }
    void init();

    const handleOnline = () => {
      if (health?.mode === "cloud" && user) {
        void triggerSync();
      }
    };
    const handleOffline = () => setStatus("offline");

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      cancelled = true;
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [health?.mode, user, triggerSync]);

  return {
    health,
    user,
    status,
    lastSyncedAt,
    syncError,
    cloudReady: health?.mode === "cloud",
    triggerSync,
  };
}
