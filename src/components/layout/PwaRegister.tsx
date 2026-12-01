/**
 * TÊN FILE: PwaRegister.tsx
 * CÔNG DỤNG: Đăng ký Service Worker (`/sw.js`) trên trình duyệt ở môi trường production để bật PWA Offline.
 * PHẠM VI DÙNG: AppShell (Root Layout).
 */
"use client";

import { useEffect } from "react";

export function PwaRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") return;
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);

  return null;
}
