/**
 * TÊN FILE: SyncStatusBadge.tsx
 * CÔNG DỤNG: Nhãn hiển thị trạng thái lưu trữ/đồng bộ trên thanh điều hướng (Local-Only / Ngoại tuyến /
 *            Đã đồng bộ / Đang đồng bộ...).
 * PHẠM VI DÙNG: Sidebar (Desktop).
 */
"use client";

import Link from "next/link";
import { Cloud, CloudOff, HardDrive, RefreshCw } from "lucide-react";
import { useCloudSync } from "@/hooks/useCloudSync";

export function SyncStatusBadge() {
  const { status, user } = useCloudSync();

  const label =
    status === "offline"
      ? "Ngoại tuyến"
      : status === "syncing"
        ? "Đang đồng bộ..."
        : status === "synced"
          ? "Đã đồng bộ"
          : user
            ? "Sẵn sàng đồng bộ"
            : "Local-First";

  const Icon =
    status === "offline"
      ? CloudOff
      : status === "syncing"
        ? RefreshCw
        : status === "synced" || user
          ? Cloud
          : HardDrive;

  return (
    <Link
      href="/settings"
      title="Xem trạng thái đồng bộ & sao lưu"
      className="flex items-center gap-2 rounded-xl border border-border bg-muted/50 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      <Icon className={`h-3.5 w-3.5 text-primary ${status === "syncing" ? "animate-spin" : ""}`} />
      <span className="truncate">{label}</span>
    </Link>
  );
}
