/**
 * TÊN FILE: RadialHud.tsx
 * CÔNG DỤNG: Vòng xoay hành động nhanh 6 nan (COMP-RADIAL-HUD) kích hoạt bằng chuột phải trên Desktop
 *            trong màn hình Làm bài (/session/[id]): Flag, Hint, Note, Chắc chắn, Phân vân, Đoán bừa.
 *            Tuân thủ Quy tắc Biên Vành Khuyên Nghiêm Ngặt (Strict Annular Boundary: 36px..122px).
 * PHẠM VI DÙNG: Màn hình Làm bài (/session/[id]).
 */
"use client";

import { useEffect, useState } from "react";

export interface RadialHudAction {
  id: string;
  label: string;
  onTrigger: () => void;
}

export interface RadialHudProps {
  open: boolean;
  center: { x: number; y: number };
  actions: RadialHudAction[];
  onClose: () => void;
}

const RIN = 36;
const ROUT = 105;
const ROUT_HOVER = 122;
const SEAM_GAP = 2.5;
const SIZE = 264;
const HALF = SIZE / 2;

function getAnnularSectorPath(rIn: number, rOut: number, startDeg: number, endDeg: number): string {
  const a1 = (startDeg * Math.PI) / 180;
  const a2 = (endDeg * Math.PI) / 180;
  const x1 = HALF + rIn * Math.cos(a1);
  const y1 = HALF + rIn * Math.sin(a1);
  const x2 = HALF + rOut * Math.cos(a1);
  const y2 = HALF + rOut * Math.sin(a1);
  const x3 = HALF + rOut * Math.cos(a2);
  const y3 = HALF + rOut * Math.sin(a2);
  const x4 = HALF + rIn * Math.cos(a2);
  const y4 = HALF + rIn * Math.sin(a2);
  return `M ${x1} ${y1} L ${x2} ${y2} A ${rOut} ${rOut} 0 0 1 ${x3} ${y3} L ${x4} ${y4} A ${rIn} ${rIn} 0 0 0 ${x1} ${y1} Z`;
}

export function RadialHud({ open, center, actions, onClose }: RadialHudProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const count = actions.length;
  const step = 360 / Math.max(1, count);

  useEffect(() => {
    if (!open) return;

    function handleMove(e: MouseEvent) {
      const dx = e.clientX - center.x;
      const dy = e.clientY - center.y;
      const distance = Math.hypot(dx, dy);
      if (distance < RIN || distance > ROUT_HOVER) {
        setHoveredIdx(null);
        return;
      }
      let angle = Math.atan2(dy, dx) * (180 / Math.PI);
      if (angle < 0) angle += 360;
      // Nan 0 hướng lên trên (-90° = 270°)
      const shifted = (angle + 90 + step / 2) % 360;
      setHoveredIdx(Math.floor(shifted / step) % count);
    }

    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }

    window.addEventListener("mousemove", handleMove);
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("keydown", handleKey);
    };
  }, [open, center.x, center.y, count, step, onClose]);

  if (!open || count === 0) return null;

  const clampedX = Math.max(HALF + 8, Math.min(window.innerWidth - HALF - 8, center.x));
  const clampedY = Math.max(HALF + 8, Math.min(window.innerHeight - HALF - 8, center.y));
  const activeAction = hoveredIdx !== null ? actions[hoveredIdx] : null;

  function handleBackdropClick() {
    if (activeAction) {
      activeAction.onTrigger();
    }
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 hidden lg:block"
      onClick={handleBackdropClick}
      onContextMenu={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div
        className="absolute"
        style={{
          left: clampedX - HALF,
          top: clampedY - HALF,
          width: SIZE,
          height: SIZE,
        }}
      >
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="h-full w-full drop-shadow-lg">
          {actions.map((action, idx) => {
            const centerDeg = -90 + idx * step;
            const startDeg = centerDeg - step / 2 + SEAM_GAP / 2;
            const endDeg = centerDeg + step / 2 - SEAM_GAP / 2;
            const isHovered = hoveredIdx === idx;
            const rOut = isHovered ? ROUT_HOVER : ROUT;
            const rLabel = (RIN + rOut) / 2;
            const rad = (centerDeg * Math.PI) / 180;
            const lx = HALF + rLabel * Math.cos(rad);
            const ly = HALF + rLabel * Math.sin(rad);

            return (
              <g key={action.id} className="cursor-pointer">
                <path
                  d={getAnnularSectorPath(RIN, rOut, startDeg, endDeg)}
                  fill={isHovered ? "var(--color-primary)" : "var(--color-card)"}
                  fillOpacity={isHovered ? 0.96 : 0.92}
                  stroke={isHovered ? "var(--color-accent)" : "var(--color-border)"}
                  strokeWidth={isHovered ? 2 : 1.5}
                />
                <text
                  x={lx}
                  y={ly + 4}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  fill={isHovered ? "var(--color-on-primary)" : "var(--color-foreground)"}
                >
                  {action.label}
                </text>
              </g>
            );
          })}

          {/* Tâm deadzone */}
          <circle
            cx={HALF}
            cy={HALF}
            r={RIN - 4}
            fill="var(--color-card)"
            stroke="var(--color-primary)"
            strokeWidth="2"
          />
          <text
            x={HALF}
            y={HALF + 4}
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fill="var(--color-muted-foreground)"
          >
            {activeAction ? "Chọn" : "Hủy"}
          </text>
        </svg>
      </div>
    </div>
  );
}
