/**
 * TÊN FILE: page.tsx (Settings)
 * CÔNG DỤNG: Trang Cài đặt (/settings) — chuyển Light/Dark Mode, chọn cường độ hiệu ứng Sakuga VFX,
 *            tra cứu bảng phím tắt PC và Export/Import toàn bộ dữ liệu IndexedDB (.json).
 * PHẠM VI DÙNG: Route `/settings`.
 */
"use client";

import { useState, useSyncExternalStore } from "react";
import { signIn, signOut } from "next-auth/react";
import { CheckCircle2, Cloud, Download, Keyboard, LogIn, LogOut, RefreshCw, Settings, Sparkles, Upload } from "lucide-react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useCloudSync } from "@/hooks/useCloudSync";
import { exportBackupJson, importBackupJson } from "@/storage/backup";

const VFX_STORAGE_KEY = "quiz_mastery_vfx_pref";
const VFX_CHANGE_EVENT = "quiz-vfx-pref-change";
type VfxPref = "auto" | "calm" | "balanced" | "hype" | "off";

function subscribeVfxPref(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(VFX_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(VFX_CHANGE_EVENT, callback);
  };
}

function getClientVfxPref(): VfxPref {
  const stored = window.localStorage.getItem(VFX_STORAGE_KEY);
  if (stored === "auto" || stored === "calm" || stored === "balanced" || stored === "hype" || stored === "off") {
    return stored;
  }
  return "auto";
}

function getServerVfxPref(): VfxPref {
  return "auto";
}

const SHORTCUTS: { key: string; desc: string }[] = [
  { key: "← / →", desc: "Chuyển nhanh sang câu trước / câu tiếp theo" },
  { key: "↑ / ↓", desc: "Di chuyển chọn đáp án lên / xuống (Trắc nghiệm, Đúng/Sai)" },
  { key: "1 – 9", desc: "Chọn nhanh đáp án trắc nghiệm hoặc Đúng (1) / Sai (2)" },
  { key: "Enter", desc: "Kiểm tra đáp án (Practice) hoặc chuyển sang câu tiếp theo" },
  { key: "F", desc: "Bật / tắt cắm cờ (Flag) câu hỏi cần xem lại" },
  { key: "H", desc: "Hiện / ẩn Gợi ý (Hint) trong chế độ Luyện tập" },
  { key: "N", desc: "Mở / đóng hộp Ghi chú cá nhân (Markdown)" },
  { key: "C", desc: "Xoay vòng độ tự tin (Chắc chắn → Phân vân → Đoán bừa)" },
  { key: "Ctrl + Enter", desc: "Mở nhanh hộp thoại Nộp bài" },
  { key: "?", desc: "Mở / đóng bảng tra cứu phím tắt trong lúc làm bài" },
  { key: "Chuột phải", desc: "Mở vòng xoay hành động nhanh Radial HUD (Desktop)" },
];

export default function SettingsPage() {
  const vfxPref = useSyncExternalStore(subscribeVfxPref, getClientVfxPref, getServerVfxPref);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { health, user, status: syncStatus, lastSyncedAt, syncError, cloudReady, triggerSync } = useCloudSync();

  function updateVfxPref(next: VfxPref) {
    window.localStorage.setItem(VFX_STORAGE_KEY, next);
    window.dispatchEvent(new Event(VFX_CHANGE_EVENT));
  }

  async function handleExport() {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const json = await exportBackupJson();
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const stamp = new Date().toISOString().slice(0, 10);
      link.href = url;
      link.download = `quiz-mastery-backup-${stamp}.json`;
      link.click();
      URL.revokeObjectURL(url);
      setStatusMessage("Đã xuất toàn bộ dữ liệu (4 bảng IndexedDB) ra file .json.");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Không thể xuất file sao lưu.");
    }
  }

  async function handleImport(file: File | undefined) {
    if (!file) return;
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const text = await file.text();
      const summary = await importBackupJson(text);
      setStatusMessage(
        `Khôi phục thành công: ${summary.decks} bộ đề, ${summary.studySessions} phiên học, ${summary.mistakes} câu sai, ${summary.notes} ghi chú.`,
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "File sao lưu không hợp lệ.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5">
        <Settings className="h-6 w-6 text-primary" />
        <h1 className="font-heading text-2xl font-bold sm:text-3xl">Cài đặt &amp; Sao lưu</h1>
      </div>

      {/* Giao diện Light / Dark */}
      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-base font-bold">Giao diện (Light / Dark Mode)</h2>
          <p className="text-sm text-muted-foreground">
            Bảng màu Education Teal &amp; Amber đạt chuẩn tương phản WCAG AA.
          </p>
        </div>
        <ThemeToggle />
      </Card>

      {/* Cường độ Sakuga VFX */}
      <Card className="space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-accent" />
          <h2 className="font-heading text-base font-bold">Hiệu ứng Sakuga VFX</h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Mặc định <strong>Tự động</strong>: tắt hoàn toàn ở Thi thử (<code>calm</code>), nhẹ nhàng ở Luyện tập (
          <code>balanced</code>) và bùng nổ 2 tông màu ở Mistake Blitz (<code>hype</code>). Luôn tôn trọng{" "}
          <code>prefers-reduced-motion</code>.
        </p>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "auto", label: "Tự động theo chế độ" },
              { id: "calm", label: "Calm (Tối giản)" },
              { id: "balanced", label: "Balanced (Vừa phải)" },
              { id: "hype", label: "Hype (Sôi động)" },
              { id: "off", label: "Tắt hiệu ứng" },
            ] as const
          ).map((opt) => (
            <Button
              key={opt.id}
              size="sm"
              variant={vfxPref === opt.id ? "primary" : "secondary"}
              onClick={() => updateVfxPref(opt.id)}
            >
              {opt.label}
            </Button>
          ))}
        </div>
      </Card>

      {/* Sao lưu & Khôi phục JSON */}
      <Card className="space-y-4">
        <div>
          <h2 className="font-heading text-base font-bold">Sao lưu &amp; Khôi phục dữ liệu (Backup / Restore)</h2>
          <p className="text-sm text-muted-foreground">
            Xuất toàn bộ 4 bảng IndexedDB (bộ đề, lịch sử phiên, sổ câu sai, ghi chú) sang file <code>.json</code> để chuyển máy hoặc lưu dự phòng.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button variant="primary" onClick={() => void handleExport()}>
            <Download className="h-4 w-4" />
            Xuất file Backup (.json)
          </Button>
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted">
            <Upload className="h-4 w-4" />
            <span>Khôi phục từ file (.json)</span>
            <input
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => void handleImport(e.target.files?.[0])}
            />
          </label>
        </div>

        {statusMessage && (
          <div className="flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 p-3 text-sm text-success">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}
        {errorMessage && (
          <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            {errorMessage}
          </div>
        )}
      </Card>

      {/* Bảng phím tắt PC */}
      <Card className="space-y-3">
        <div className="flex items-center gap-2">
          <Keyboard className="h-5 w-5 text-primary" />
          <h2 className="font-heading text-base font-bold">Phím tắt bàn phím (PC)</h2>
        </div>
        <div className="divide-y divide-border">
          {SHORTCUTS.map((s) => (
            <div key={s.key} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
              <span className="text-muted-foreground">{s.desc}</span>
              <kbd className="rounded-lg border border-border bg-muted px-2.5 py-1 font-mono text-xs font-semibold text-foreground">
                {s.key}
              </kbd>
            </div>
          ))}
        </div>
      </Card>

      {/* Cloud Sync (MongoDB Atlas + Google OAuth) */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cloud className="h-5 w-5 text-primary" />
            <h2 className="font-heading text-base font-bold">
              Đồng bộ Đám mây (Google OAuth + MongoDB Atlas)
            </h2>
          </div>
          <Badge tone={cloudReady ? "success" : "accent"}>
            {cloudReady ? "Cloud sẵn sàng" : "Chế độ Local-Only"}
          </Badge>
        </div>

        {!cloudReady ? (
          <p className="text-sm text-muted-foreground">
            Ứng dụng đang chạy <strong>100% Local-First (IndexedDB)</strong> vì chưa thiết lập{" "}
            <code className="font-mono">MONGODB_URI</code> và Google OAuth trong{" "}
            <code className="font-mono">.env.local</code>. Xem hướng dẫn từng bước trong file{" "}
            <code className="font-mono">SETUP_GUIDE.md</code> để bật đồng bộ đa thiết bị.
          </p>
        ) : user ? (
          <div className="space-y-3">
            <p className="text-sm text-foreground">
              Đang đăng nhập: <strong>{user.name ?? user.email}</strong> ({user.email})
            </p>
            {lastSyncedAt && (
              <p className="font-mono text-xs text-muted-foreground">Lần đồng bộ gần nhất: {lastSyncedAt}</p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button
                variant="primary"
                size="sm"
                disabled={syncStatus === "syncing"}
                onClick={() => void triggerSync()}
              >
                <RefreshCw className={`h-4 w-4 ${syncStatus === "syncing" ? "animate-spin" : ""}`} />
                {syncStatus === "syncing" ? "Đang đồng bộ..." : "Đồng bộ ngay"}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void signOut({ callbackUrl: "/settings" })}
              >
                <LogOut className="h-4 w-4" />
                Đăng xuất
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Đăng nhập Google 1-click để đồng bộ bộ đề, lịch sử phiên, sổ câu sai và ghi chú giữa máy tính và điện thoại.
            </p>
            <Button
              variant="primary"
              size="sm"
              onClick={() => void signIn("google", { callbackUrl: "/settings" })}
            >
              <LogIn className="h-4 w-4" />
              Đăng nhập bằng Google
            </Button>
          </div>
        )}

        {syncError && (
          <p className="text-xs font-medium text-destructive">Lỗi đồng bộ: {syncError}</p>
        )}
        {health && (
          <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
            <span>MongoDB: {health.mongodbConnected ? "Đã kết nối" : health.mongodbConfigured ? "Chưa kết nối được" : "Chưa cấu hình"}</span>
            <span>•</span>
            <span>Google OAuth: {health.authConfigured ? "Đã cấu hình" : "Chưa cấu hình"}</span>
          </div>
        )}
      </Card>
    </div>
  );
}
