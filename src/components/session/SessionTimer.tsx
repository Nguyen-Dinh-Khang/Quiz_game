/**
 * TÊN FILE: SessionTimer.tsx
 * CÔNG DỤNG: Đồng hồ hiển thị thời gian làm bài (đếm lên ở Practice hoặc đếm ngược ở Exam có giới hạn),
 *            dùng font JetBrains Mono và tự động gọi onTimeUp khi hết giờ.
 * PHẠM VI DÙNG: Màn hình Làm bài (/session/[id]).
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { Clock } from "lucide-react";

export interface SessionTimerProps {
  startedAt: string;
  /** Giới hạn thời gian (giây) cho chế độ Exam; null nếu không giới hạn. */
  timeLimitSec: number | null;
  paused?: boolean;
  compact?: boolean;
  onTimeUp?: () => void;
}

/** Định dạng giây thành mm:ss hoặc hh:mm:ss. */
export function formatDuration(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function SessionTimer({
  startedAt,
  timeLimitSec,
  paused = false,
  compact = false,
  onTimeUp,
}: SessionTimerProps) {
  const [elapsedSec, setElapsedSec] = useState(0);
  const firedRef = useRef(false);

  useEffect(() => {
    if (paused) return;
    const startMs = Date.parse(startedAt);
    const update = () => {
      const diff = Number.isNaN(startMs) ? 0 : Math.max(0, Math.floor((Date.now() - startMs) / 1000));
      setElapsedSec(diff);
      if (timeLimitSec !== null && diff >= timeLimitSec && !firedRef.current) {
        firedRef.current = true;
        onTimeUp?.();
      }
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [startedAt, timeLimitSec, paused, onTimeUp]);

  const remaining = timeLimitSec !== null ? Math.max(0, timeLimitSec - elapsedSec) : null;
  const isUrgent = remaining !== null && remaining <= 60;

  return (
    <div
      className={`inline-flex shrink-0 items-center rounded-xl border font-mono font-semibold ${
        compact ? "min-h-10 gap-1.5 px-2.5 py-1.5 text-xs" : "gap-2 px-3 py-1.5 text-sm"
      } ${
        isUrgent
          ? "border-destructive bg-destructive/10 text-destructive"
          : "border-border bg-card text-foreground"
      }`}
    >
      <Clock className={compact ? "h-3.5 w-3.5 shrink-0" : "h-4 w-4"} />
      <span>{remaining !== null ? formatDuration(remaining) : formatDuration(elapsedSec)}</span>
    </div>
  );
}
