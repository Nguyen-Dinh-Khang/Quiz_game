/**
 * TÊN FILE: OrbitalTimeline.tsx
 * CÔNG DỤNG: Dòng thời gian quỹ đạo sóng hình sin (Orbital / Waveform Timeline) trực quan hóa chuỗi phiên học
 *            theo đặc tả COMP-ORBITAL-TIMELINE: hiển thị dạng sóng trên màn hình >= 700px (md) và tự động
 *            fallback về danh sách dọc chuẩn trên Mobile < 700px.
 * PHẠM VI DÙNG: Trang Thống kê Dài hạn (/analytics).
 */
"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { ProgressPoint } from "@/engine/analytics";

const STAGE_WIDTH = 720;
const STAGE_HEIGHT = 240;
const Y_CENTER = 124;
const AMPLITUDE = 44;
const WAVELENGTH = 380;
const STEP_X = 140;

export interface OrbitalTimelineProps {
  items: ProgressPoint[];
}

function buildWavePath(): string {
  const parts: string[] = [];
  for (let x = 0; x <= STAGE_WIDTH; x += 12) {
    const phase = ((x - STAGE_WIDTH / 2) * 2 * Math.PI) / WAVELENGTH;
    const y = Y_CENTER - AMPLITUDE * Math.cos(phase);
    parts.push(`${x === 0 ? "M" : "L"} ${x} ${y.toFixed(1)}`);
  }
  return parts.join(" ");
}

const WAVE_PATH = buildWavePath();

export function OrbitalTimeline({ items }: OrbitalTimelineProps) {
  const [activeIndex, setActiveIndex] = useState<number>(Math.max(0, items.length - 1));
  const safeIndex = Math.min(activeIndex, Math.max(0, items.length - 1));
  const activeItem = items[safeIndex] ?? null;

  if (items.length === 0) {
    return (
      <Card className="py-10 text-center text-sm text-muted-foreground">
        Chưa có lịch sử phiên học hoàn thành nào để hiển thị trên Orbital Timeline.
      </Card>
    );
  }

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-base font-bold text-foreground">
            Dòng thời gian Quỹ đạo Sóng (Orbital Timeline)
          </h2>
          <p className="text-xs text-muted-foreground">
            Chọn từng hạt mốc trên sóng để xem chi tiết phiên học (tự chuyển danh sách dọc trên Mobile)
          </p>
        </div>

        <div className="hidden items-center gap-1.5 md:flex">
          <Button
            size="sm"
            variant="secondary"
            disabled={safeIndex <= 0}
            aria-label="Phiên trước"
            onClick={() => setActiveIndex(Math.max(0, safeIndex - 1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="px-2 font-mono text-xs text-muted-foreground">
            {safeIndex + 1} / {items.length}
          </span>
          <Button
            size="sm"
            variant="secondary"
            disabled={safeIndex >= items.length - 1}
            aria-label="Phiên sau"
            onClick={() => setActiveIndex(Math.min(items.length - 1, safeIndex + 1))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Desktop >= 768px (md): Sóng quỹ đạo SVG */}
      <div className="hidden space-y-3 md:block">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-muted/30">
          <svg
            viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}
            className="h-60 w-full select-none"
            role="img"
            aria-label="Dòng thời gian sóng các phiên học"
          >
            <defs>
              <linearGradient id="orbitalWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="var(--color-secondary)" stopOpacity="0.35" />
                <stop offset="50%" stopColor="var(--color-primary)" stopOpacity="1" />
                <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0.7" />
              </linearGradient>
            </defs>

            <path
              d={WAVE_PATH}
              fill="none"
              stroke="url(#orbitalWaveGrad)"
              strokeWidth="3.5"
              strokeLinecap="round"
            />

            {items.map((item, idx) => {
              const offsetFromActive = idx - safeIndex;
              const x = STAGE_WIDTH / 2 + offsetFromActive * STEP_X;
              if (x < -40 || x > STAGE_WIDTH + 40) return null;
              const phase = ((x - STAGE_WIDTH / 2) * 2 * Math.PI) / WAVELENGTH;
              const y = Y_CENTER - AMPLITUDE * Math.cos(phase);
              const isActive = idx === safeIndex;

              return (
                <g
                  key={item.id}
                  className="cursor-pointer"
                  onClick={() => setActiveIndex(idx)}
                >
                  {isActive && (
                    <circle
                      cx={x}
                      cy={y}
                      r={24}
                      fill="var(--color-primary)"
                      fillOpacity={0.18}
                    />
                  )}
                  <circle
                    cx={x}
                    cy={y}
                    r={isActive ? 15 : 10}
                    fill={isActive ? "var(--color-primary)" : "var(--color-card)"}
                    stroke={isActive ? "var(--color-accent)" : "var(--color-primary)"}
                    strokeWidth={isActive ? 3 : 2}
                  />
                  <text
                    x={x}
                    y={y + 4}
                    textAnchor="middle"
                    fontSize={isActive ? 10 : 9}
                    fontWeight="700"
                    fill={isActive ? "var(--color-on-primary)" : "var(--color-foreground)"}
                  >
                    {item.accuracyPct}%
                  </text>
                  <text
                    x={x}
                    y={y + (isActive ? 36 : 28)}
                    textAnchor="middle"
                    fontSize={11}
                    fill="var(--color-muted-foreground)"
                  >
                    {item.dateLabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {activeItem && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 p-3.5">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="primary">{activeItem.dateLabel}</Badge>
                <Badge tone="accent">{activeItem.mode}</Badge>
                <span className="font-mono text-xs font-semibold text-success">
                  {activeItem.correctCount}/{activeItem.totalQuestions} câu đúng ({activeItem.accuracyPct}%)
                </span>
                {activeItem.retrySessions.length > 0 && (
                  <Badge tone="neutral">↻ {activeItem.retrySessions.length} lần làm lại</Badge>
                )}
              </div>
              <p className="truncate font-heading text-sm font-bold text-foreground">{activeItem.deckTitle}</p>
            </div>
            <Link href={`/session/${activeItem.id}/report`}>
              <Button size="sm" variant="secondary">
                <ExternalLink className="h-3.5 w-3.5" />
                Xem báo cáo
              </Button>
            </Link>
          </div>
        )}
      </div>

      {/* Mobile < 768px: Fallback danh sách Timeline dọc chuẩn */}
      <ol className="space-y-2.5 border-l-2 border-primary/30 pl-4 md:hidden">
        {[...items].reverse().slice(0, 8).map((item) => (
          <li key={item.id} className="relative rounded-xl border border-border bg-muted/30 p-3">
            <span className="absolute -left-[22px] top-4 h-3 w-3 rounded-full bg-primary" />
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs text-muted-foreground">{item.dateLabel}</span>
              <Badge tone="primary">{item.accuracyPct}%</Badge>
            </div>
            <p className="mt-1 truncate text-sm font-semibold text-foreground">{item.deckTitle}</p>
            <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
              <span>
                {item.correctCount}/{item.totalQuestions} câu • {item.totalTimeSec}s
                {item.retrySessions.length > 0 ? ` • ↻ ${item.retrySessions.length}` : ""}
              </span>
              <Link href={`/session/${item.id}/report`} className="font-medium text-primary hover:underline">
                Báo cáo
              </Link>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}
