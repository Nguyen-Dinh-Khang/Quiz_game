/**
 * TÊN FILE: useCloudSync.ts
 * CÔNG DỤNG: Custom Hook quản lý trạng thái kết nối mạng, trạng thái Cloud Sync (`/api/health`),
 *            tài khoản Google OAuth (`/api/auth/session`) và tự động đồng bộ Delta Sync khi có mạng.
 * PHẠM VI DÙNG: SyncStatusBadge (Sidebar) và trang Cài đặt (/settings).
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchAuthUser,
  fetchCloudHealth,
  syncWithCloud,
  type AuthUserInfo,
  type CloudHealthInfo,
} from "@/storage/sync.service";

export type SyncUiStatus = "local-only" | "offline" | "idle" | "syncing" | "synced" | "error";

interface CloudBootstrapState {
  health: CloudHealthInfo;
  user: AuthUserInfo | null;
}

// Cache & gộp request khởi tạo dùng chung giữa Sidebar và /settings để tránh gọi trùng /api/health & /api/auth/session
let cachedBootstrap: CloudBootstrapState | null = null;
let inflightBootstrap: Promise<CloudBootstrapState> | null = null;

function resolveInitialStatus(bootstrap: CloudBootstrapState | null): SyncUiStatus {
  if (!bootstrap) return "local-only";
  if (bootstrap.health.mode !== "cloud") return "local-only";
  return bootstrap.user ? "idle" : "local-only";
}

function loadCloudBootstrap(): Promise<CloudBootstrapState> {
  if (cachedBootstrap) return Promise.resolve(cachedBootstrap);
  if (!inflightBootstrap) {
    inflightBootstrap = Promise.all([fetchCloudHealth(), fetchAuthUser()])
      .then(([health, user]) => {
        cachedBootstrap = { health, user };
        return cachedBootstrap;
      })
      .finally(() => {
        inflightBootstrap = null;
      });
  }
  return inflightBootstrap;
}

/**
 * Hook theo dõi trạng thái đồng bộ đám mây và cung cấp hàm triggerSync.
 * @returns Trạng thái health, user, status, lastSyncedAt và hàm triggerSync.
 */
export function useCloudSync() {
  const [health, setHealth] = useState<CloudHealthInfo | null>(() => cachedBootstrap?.health ?? null);
  const [user, setUser] = useState<AuthUserInfo | null>(() => cachedBootstrap?.user ?? null);
  const [status, setStatus] = useState<SyncUiStatus>(() => resolveInitialStatus(cachedBootstrap));
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const cloudStateRef = useRef<{ mode: string | undefined; hasUser: boolean }>({
    mode: health?.mode,
    hasUser: Boolean(user),
  });

  useEffect(() => {
    cloudStateRef.current = { mode: health?.mode, hasUser: Boolean(user) };
  }, [health?.mode, user]);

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

  // Chỉ khởi tạo kiểm tra trạng thái Cloud & session 1 lần khi mount (tránh vòng lặp re-fetch)
  useEffect(() => {
    let cancelled = false;

    async function init() {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        if (!cancelled) setStatus("offline");
        return;
      }
      try {
        const result = await loadCloudBootstrap();
        if (cancelled) return;
        setHealth(result.health);
        setUser(result.user);
        setStatus(resolveInitialStatus(result));
      } catch {
        if (!cancelled) setStatus("local-only");
      }
    }

    if (!cachedBootstrap) {
      void init();
    }

    const handleOnline = () => {
      if (cloudStateRef.current.mode === "cloud" && cloudStateRef.current.hasUser) {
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
  }, [triggerSync]);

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
