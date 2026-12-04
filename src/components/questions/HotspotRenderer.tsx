/**
 * TÊN FILE: HotspotRenderer.tsx
 * CÔNG DỤNG: Plugin hiển thị câu hỏi `hotspot` — hiển thị sơ đồ/hình ảnh và cho phép người học chạm trực tiếp
 *            để đặt ghim theo tọa độ phần trăm `(0..100)`, vẽ vòng tròn vùng đích khi công bố đáp án.
 * PHẠM VI DÙNG: Đăng ký trong QuestionRenderer.tsx.
 */
"use client";

import { useMemo, type MouseEvent } from "react";
import { CheckCircle2, MapPin, XCircle } from "lucide-react";
import { RichContent } from "@/components/ui/RichContent";
import { findHitTarget } from "@/engine/question-types/hotspot";
import { isStringRecord } from "@/engine/text";
import type { HotspotQuestion } from "@/types/question";
import type { QuestionRendererProps } from "./types";

export function HotspotRenderer({
  question,
  value,
  onChange,
  disabled = false,
  revealAnswer = false,
}: QuestionRendererProps<HotspotQuestion>) {
  const coords = useMemo<{ x: number; y: number } | null>(() => {
    if (!isStringRecord(value)) return null;
    const x = Number(value.x);
    const y = Number(value.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    return { x, y };
  }, [value]);

  const hitTarget = coords ? findHitTarget(question, coords.x, coords.y) : undefined;

  function handleImageClick(e: MouseEvent<HTMLButtonElement>) {
    if (disabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    onChange({ x: x.toFixed(2), y: y.toFixed(2) });
  }

  return (
    <div className="space-y-4">
      <RichContent content={question.prompt} className="text-base font-medium text-foreground sm:text-lg" />
      <p className="text-xs text-muted-foreground">
        Bấm trực tiếp lên đúng vị trí trên hình/sơ đồ để đặt ghim chọn đáp án.
      </p>

      <div className="overflow-hidden rounded-2xl border border-border bg-card p-2">
        <button
          type="button"
          disabled={disabled}
          onClick={handleImageClick}
          aria-label={question.imageAlt ?? "Vùng chọn vị trí trên sơ đồ"}
          className={`relative block w-full overflow-hidden rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
            disabled ? "cursor-default" : "cursor-crosshair"
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={question.imageUrl}
            alt={question.imageAlt ?? question.prompt}
            className="block h-auto w-full select-none object-contain"
            draggable={false}
          />

          {/* Vùng đích hiển thị khi công bố đáp án */}
          {revealAnswer && (
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              {question.targets.map((target) => (
                <circle
                  key={target.id}
                  cx={target.x}
                  cy={target.y}
                  r={target.radius}
                  fill="rgba(16, 185, 129, 0.22)"
                  stroke="#10b981"
                  strokeWidth="0.9"
                  strokeDasharray="2 1.2"
                />
              ))}
            </svg>
          )}

          {/* Nhãn vùng đích khi công bố đáp án */}
          {revealAnswer &&
            question.targets.map((target) => (
              <span
                key={`label-${target.id}`}
                style={{ left: `${target.x}%`, top: `${Math.max(6, target.y - target.radius - 2)}%` }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-success px-2 py-0.5 text-[11px] font-semibold text-white shadow-sm"
              >
                <RichContent content={target.label} inline />
              </span>
            ))}

          {/* Ghim vị trí người học chọn */}
          {coords && (
            <span
              style={{ left: `${coords.x}%`, top: `${coords.y}%` }}
              className={`pointer-events-none absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white shadow-md ${
                !revealAnswer
                  ? "bg-primary text-on-primary"
                  : hitTarget
                    ? "bg-success text-white"
                    : "bg-destructive text-white"
              }`}
            >
              <MapPin className="h-4 w-4" />
            </span>
          )}
        </button>
      </div>

      {coords && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {revealAnswer && hitTarget && <CheckCircle2 className="h-4 w-4 text-success" />}
          {revealAnswer && !hitTarget && <XCircle className="h-4 w-4 text-destructive" />}
          <span className="font-mono">
            Vị trí đã chọn: ({coords.x.toFixed(1)}%, {coords.y.toFixed(1)}%)
          </span>
          {revealAnswer && hitTarget && (
            <span className="font-semibold text-success">
              — Trúng vùng: <RichContent content={hitTarget.label} inline />
            </span>
          )}
        </div>
      )}
    </div>
  );
}
