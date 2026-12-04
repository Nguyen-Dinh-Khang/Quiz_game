/**
 * TÊN FILE: ConfidenceMeter.tsx
 * CÔNG DỤNG: Bộ chọn độ tự tin (Chắc chắn / Phân vân / Đoán bừa) giúp phát hiện "Ảo tưởng kiến thức".
 * PHẠM VI DÙNG: Màn hình Làm bài (/session/[id]).
 */
"use client";

import type { Confidence } from "@/types/session";

export interface ConfidenceMeterProps {
  value: Confidence;
  onChange: (next: Confidence) => void;
  disabled?: boolean;
}

const LEVELS: { value: Exclude<Confidence, null>; label: string; activeClass: string }[] = [
  { value: "sure", label: "Chắc chắn", activeClass: "border-success bg-success/15 text-success" },
  { value: "unsure", label: "Phân vân", activeClass: "border-accent bg-accent/15 text-accent" },
  { value: "guess", label: "Đoán bừa", activeClass: "border-destructive bg-destructive/15 text-destructive" },
];

export function ConfidenceMeter({ value, onChange, disabled = false }: ConfidenceMeterProps) {
  return (
    <div className="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2">
      <span className="text-xs font-medium text-muted-foreground">Độ tự tin:</span>
      <div
        className="grid w-full grid-cols-3 gap-1.5 sm:flex sm:w-auto sm:flex-wrap"
        role="group"
        aria-label="Đánh giá độ tự tin"
      >
        {LEVELS.map((level) => {
          const active = value === level.value;
          return (
            <button
              key={level.value}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              onClick={() => onChange(active ? null : level.value)}
              className={`min-h-10 cursor-pointer whitespace-nowrap rounded-lg border px-2 py-1 text-center text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-default disabled:opacity-60 sm:px-3 ${
                active ? level.activeClass : "border-border bg-card text-muted-foreground hover:bg-muted"
              }`}
            >
              {level.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
