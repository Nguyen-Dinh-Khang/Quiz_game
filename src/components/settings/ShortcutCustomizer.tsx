/**
 * TÊN FILE: ShortcutCustomizer.tsx
 * CÔNG DỤNG: Giao diện tùy chỉnh phím tắt bàn phím (PC) tại trang /settings:
 *            phân nhóm hành động, ghi tổ hợp phím trực tiếp, chống trùng phím / phím cố định,
 *            và khôi phục mặc định từng phím hoặc toàn bộ.
 * PHẠM VI DÙNG: Route `/settings`.
 */
"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AlertCircle, Keyboard, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import {
  DEFAULT_SHORTCUTS,
  FIXED_SYSTEM_SHORTCUTS,
  SHORTCUT_DEFINITIONS,
  SHORTCUT_GROUP_LABELS,
  formatShortcutLabel,
  normalizeKeyCombo,
  type ShortcutActionId,
  type ShortcutGroup,
} from "@/engine/shortcuts";
import { useShortcuts } from "@/hooks/useShortcuts";

const GROUP_ORDER: readonly ShortcutGroup[] = ["navigation", "answer", "tools", "system"];
const MOBILE_WIDTH_QUERY = "(max-width: 767px)";
const TOUCH_ONLY_QUERY = "(hover: none) and (pointer: coarse)";
const FINE_POINTER_QUERY = "(any-pointer: fine)";

/**
 * Đăng ký lắng nghe thay đổi kích thước hoặc thiết bị trỏ để tự động ẩn mục phím tắt PC trên thiết bị di động.
 * @param callback Hàm thông báo cho React đồng bộ lại trạng thái khi media query thay đổi.
 * @returns Hàm hủy đăng ký listener.
 */
function subscribeKeyboardDeviceQuery(callback: () => void): () => void {
  const queries = [
    window.matchMedia(MOBILE_WIDTH_QUERY),
    window.matchMedia(TOUCH_ONLY_QUERY),
    window.matchMedia(FINE_POINTER_QUERY),
  ];
  for (const mq of queries) {
    mq.addEventListener("change", callback);
  }
  return () => {
    for (const mq of queries) {
      mq.removeEventListener("change", callback);
    }
  };
}

/**
 * Kiểm tra xem thiết bị hiện tại có phải điện thoại hoặc máy thuần cảm ứng không có bàn phím/chuột rời hay không.
 * @returns `true` nếu cần ẩn mục tùy chỉnh phím tắt PC.
 */
function getClientShouldHideShortcuts(): boolean {
  const isNarrowMobile = window.matchMedia(MOBILE_WIDTH_QUERY).matches;
  const isTouchOnly =
    window.matchMedia(TOUCH_ONLY_QUERY).matches &&
    !window.matchMedia(FINE_POINTER_QUERY).matches;
  return isNarrowMobile || isTouchOnly;
}

function getServerShouldHideShortcuts(): boolean {
  return false;
}

export function ShortcutCustomizer() {
  const { shortcuts, hasCustomShortcuts, updateShortcut, resetShortcut, resetAllShortcuts } = useShortcuts();
  const [recordingId, setRecordingId] = useState<ShortcutActionId | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const shouldHideShortcuts = useSyncExternalStore(
    subscribeKeyboardDeviceQuery,
    getClientShouldHideShortcuts,
    getServerShouldHideShortcuts,
  );

  useEffect(() => {
    if (!recordingId || shouldHideShortcuts) return;

    function handleCapture(e: KeyboardEvent) {
      e.preventDefault();
      e.stopPropagation();

      if (e.key === "Escape") {
        setRecordingId(null);
        setErrorMsg(null);
        return;
      }

      const combo = normalizeKeyCombo(e);
      if (!combo) return;

      const result = updateShortcut(recordingId!, combo);
      if (!result.ok) {
        setErrorMsg(result.errorMessage ?? "Không thể gán phím này.");
        return;
      }

      setErrorMsg(null);
      setRecordingId(null);
    }

    window.addEventListener("keydown", handleCapture, { capture: true });
    return () => window.removeEventListener("keydown", handleCapture, { capture: true });
  }, [recordingId, shouldHideShortcuts, updateShortcut]);

  if (shouldHideShortcuts) return null;

  return (
    <Card id="shortcuts" className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Keyboard className="h-5 w-5 text-primary" />
            <h2 className="font-heading text-base font-bold">Phím tắt bàn phím (PC)</h2>
            {hasCustomShortcuts && <Badge tone="primary">Đã tùy chỉnh</Badge>}
          </div>
          <p className="text-sm text-muted-foreground">
            Nhấn vào nút phím bất kỳ để gán tổ hợp phím mới (hỗ trợ <code>Ctrl</code>, <code>Alt</code>,{" "}
            <code>Shift</code>). Nhấn <code>Esc</code> để hủy khi đang ghi phím.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          disabled={!hasCustomShortcuts}
          onClick={() => {
            resetAllShortcuts();
            setRecordingId(null);
            setErrorMsg(null);
          }}
        >
          <RotateCcw className="h-4 w-4" />
          Khôi phục mặc định
        </Button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="space-y-5">
        {GROUP_ORDER.map((group) => {
          const items = SHORTCUT_DEFINITIONS.filter((d) => d.group === group);
          return (
            <div key={group} className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {SHORTCUT_GROUP_LABELS[group]}
              </h3>
              <div className="divide-y divide-border rounded-xl border border-border bg-background/40 px-3">
                {items.map((def) => {
                  const currentCombo = shortcuts[def.id];
                  const isCustom = currentCombo !== DEFAULT_SHORTCUTS[def.id];
                  const isRecording = recordingId === def.id;

                  return (
                    <div
                      key={def.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-foreground">{def.label}</p>
                        <p className="text-xs text-muted-foreground">{def.description}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        {isCustom && !isRecording && (
                          <button
                            type="button"
                            title={`Đặt lại về ${formatShortcutLabel(def.defaultCombo)}`}
                            aria-label={`Đặt lại phím ${def.label} về mặc định`}
                            onClick={() => {
                              resetShortcut(def.id);
                              setErrorMsg(null);
                            }}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setErrorMsg(null);
                            setRecordingId((prev) => (prev === def.id ? null : def.id));
                          }}
                          className={`min-h-8 min-w-20 cursor-pointer rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                            isRecording
                              ? "animate-pulse border-primary bg-primary/15 text-primary"
                              : isCustom
                                ? "border-primary/50 bg-primary/10 text-primary hover:bg-primary/20"
                                : "border-border bg-muted text-foreground hover:bg-muted/80"
                          }`}
                        >
                          {isRecording ? "Nhấn phím mới..." : formatShortcutLabel(currentCombo)}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* Nhóm phím cố định hệ thống */}
        <div className="space-y-1.5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Phím cố định hệ thống
          </h3>
          <div className="divide-y divide-border rounded-xl border border-border bg-muted/20 px-3">
            {FIXED_SYSTEM_SHORTCUTS.map((item) => (
              <div
                key={item.key}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
              >
                <span className="text-muted-foreground">{item.description}</span>
                <kbd className="rounded-lg border border-border bg-muted/60 px-2.5 py-1 font-mono text-xs font-semibold text-muted-foreground">
                  {item.key}
                </kbd>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}
