/**
 * TÊN FILE: Sidebar.tsx
 * CÔNG DỤNG: Thanh điều hướng chính trên Desktop (>= 1024px) sử dụng Bánh Xe Nan Quạt Cơ Học
 *            (COMP-ROTARY-WHEEL — Annular Spoke Wheel bám sát mép trái x = 0, hiệu ứng phóng to khi hover,
 *            xoay bằng lăn chuột hoặc click nan quạt để chuyển giữa các giao diện chính).
 * PHẠM VI DÙNG: Root Layout (AppShell). Trên Mobile (< 1024px) tự động fallback sang MobileNav.
 */
"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, ChevronUp, GraduationCap } from "lucide-react";
import { fireSakuga } from "@/components/ui/sakuga";
import { NAV_ITEMS } from "./nav-items";
import { SyncStatusBadge } from "./SyncStatusBadge";
import { ThemeToggle } from "./ThemeToggle";

const STAGE_WIDTH = 300;
const STAGE_HEIGHT = 480;
const XC = -335;
const YC = 240;
const RIN = 340;
const ROUT = 602;
const ROUT_HOVER = 624;
const RMID = 468;
const STEP_ANGLE = 13.5;
const GAP_ANGLE = 0.55;
const VISIBLE_LIMIT = 36;

function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function getSectorPath(rIn: number, rOut: number, a1Deg: number, a2Deg: number): string {
  const a1 = (a1Deg * Math.PI) / 180;
  const a2 = (a2Deg * Math.PI) / 180;
  const x1 = XC + rIn * Math.cos(a1);
  const y1 = YC + rIn * Math.sin(a1);
  const x2 = XC + rOut * Math.cos(a1);
  const y2 = YC + rOut * Math.sin(a1);
  const x3 = XC + rOut * Math.cos(a2);
  const y3 = YC + rOut * Math.sin(a2);
  const x4 = XC + rIn * Math.cos(a2);
  const y4 = YC + rIn * Math.sin(a2);
  return `M ${x1} ${y1} L ${x2} ${y2} A ${rOut} ${rOut} 0 0 1 ${x3} ${y3} L ${x4} ${y4} A ${rIn} ${rIn} 0 0 0 ${x1} ${y1} Z`;
}

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const routeActiveIndex = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => isActivePath(pathname, item.href)),
  );
  const [wheelOffset, setWheelOffset] = useState<number>(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const wheelAccumRef = useRef<number>(0);

  // Tâm hiển thị xoay mượt quanh trang đang mở + độ lệch khi lăn chuột
  const centerIdx = Math.max(0, Math.min(NAV_ITEMS.length - 1, routeActiveIndex + wheelOffset));

  const nudgeWheel = useCallback(
    (delta: number) => {
      setWheelOffset((prev) => {
        const nextCenter = Math.max(0, Math.min(NAV_ITEMS.length - 1, routeActiveIndex + prev + delta));
        return nextCenter - routeActiveIndex;
      });
    },
    [routeActiveIndex],
  );

  // Prefetch sẵn toàn bộ 6 route chính ngay khi Sidebar mount để chuyển trang tức thì trên Production
  useEffect(() => {
    for (const item of NAV_ITEMS) {
      router.prefetch(item.href);
    }
  }, [router]);

  // Gắn listener non-passive để chặn cuộn trang khi lăn chuột trên bánh xe và tích lũy deltaY mượt cho trackpad
  useEffect(() => {
    const navEl = navRef.current;
    if (!navEl) return;

    function onWheel(e: globalThis.WheelEvent) {
      if (e.cancelable) {
        e.preventDefault();
      }
      if (Math.sign(e.deltaY) !== Math.sign(wheelAccumRef.current)) {
        wheelAccumRef.current = 0;
      }
      wheelAccumRef.current += e.deltaY;
      if (Math.abs(wheelAccumRef.current) >= 32) {
        nudgeWheel(wheelAccumRef.current > 0 ? 1 : -1);
        wheelAccumRef.current = 0;
      }
    }

    navEl.addEventListener("wheel", onWheel, { passive: false });
    return () => navEl.removeEventListener("wheel", onWheel);
  }, [nudgeWheel]);

  function handleNavigate(href: string, e: MouseEvent<SVGGElement>) {
    e.currentTarget.blur();
    fireSakuga("confirm", { x: e.clientX, y: e.clientY, word: "GOGO!" });
    setWheelOffset(0);
    router.push(href);
  }

  return (
    <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[300px] lg:shrink-0 lg:flex-col lg:overflow-hidden lg:border-r lg:border-border/70 lg:bg-background/80">
      {/* Header thương hiệu */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-border/70 bg-card/80 px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-on-primary">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-heading text-base font-bold text-foreground">Quiz Mastery</p>
            <p className="truncate text-xs text-muted-foreground">Rotary Navigation</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Xoay bánh xe lên"
            disabled={centerIdx <= 0}
            onClick={() => nudgeWheel(-1)}
            className="sakuga-press inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-foreground hover:bg-muted disabled:opacity-35"
          >
            <ChevronUp className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Xoay bánh xe xuống"
            disabled={centerIdx >= NAV_ITEMS.length - 1}
            onClick={() => nudgeWheel(1)}
            className="sakuga-press inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-foreground hover:bg-muted disabled:opacity-35"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Vành Bánh Xe Nan Quạt Cơ Học (Annular Spoke Wheel) bám sát mép trái x = 0 */}
      <nav
        ref={navRef}
        aria-label="Điều hướng chính (Bánh xe Nan quạt)"
        className="relative flex flex-1 items-center overflow-hidden overscroll-contain"
      >
        <svg
          viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}
          className="h-full max-h-[520px] w-full select-none"
        >
          {NAV_ITEMS.map((item, idx) => {
            const Icon = item.icon;
            const angle = (idx - centerIdx) * STEP_ANGLE;
            const isVisible = Math.abs(angle) <= VISIBLE_LIMIT;

            const isActive = isActivePath(pathname, item.href);
            const isHovered = hoveredIdx === idx;
            const isExpanded = isHovered || isActive;
            const rOut = isExpanded ? ROUT_HOVER : ROUT;
            const halfSpan = STEP_ANGLE / 2 - GAP_ANGLE / 2;

            return (
              <g
                key={item.href}
                role="link"
                tabIndex={isVisible ? 0 : -1}
                aria-label={item.label}
                aria-current={isActive ? "page" : undefined}
                className="cursor-pointer outline-none"
                style={{
                  transform: `rotate(${angle}deg)`,
                  transformOrigin: `${XC}px ${YC}px`,
                  transition: "transform 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease",
                  opacity: isVisible ? 1 : 0,
                  pointerEvents: isVisible ? "auto" : "none",
                }}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx((prev) => (prev === idx ? null : prev))}
                onClick={(e) => handleNavigate(item.href, e)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.currentTarget.blur();
                    setWheelOffset(0);
                    router.push(item.href);
                  }
                }}
              >
                <path
                  d={getSectorPath(RIN, rOut, -halfSpan, halfSpan)}
                  fill={isActive ? "var(--color-primary)" : "var(--color-card)"}
                  stroke={isActive ? "var(--color-accent)" : isHovered ? "var(--color-primary)" : "var(--color-border)"}
                  strokeWidth={isExpanded ? 2.2 : 1.2}
                  style={{ transition: "d 220ms cubic-bezier(0.22, 1, 0.36, 1), fill 180ms ease, stroke 180ms ease" }}
                />

                <foreignObject
                  x={XC + RMID - 110}
                  y={YC - 24}
                  width={220}
                  height={48}
                  className="pointer-events-none"
                  style={{
                    transform: isExpanded ? "translateX(10px)" : "translateX(0px)",
                    transition: "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                >
                  <div className="flex h-full items-center gap-2.5 px-3">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        isActive ? "bg-white/20 text-on-primary" : "bg-primary/10 text-primary"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`truncate font-heading text-sm font-bold leading-tight ${
                          isActive ? "text-on-primary" : "text-foreground"
                        }`}
                      >
                        {item.label}
                      </p>
                      <p
                        className={`truncate text-[10px] ${
                          isActive ? "text-on-primary/80" : "text-muted-foreground"
                        }`}
                      >
                        {isActive ? "Đang mở" : "Nhấn để chuyển"}
                      </p>
                    </div>
                  </div>
                </foreignObject>
              </g>
            );
          })}
        </svg>
      </nav>

      {/* Footer trạng thái đồng bộ & Theme */}
      <div className="shrink-0 space-y-2 border-t border-border/70 bg-card/80 p-3">
        <SyncStatusBadge />
        <div className="flex items-center justify-between gap-2">
          <ThemeToggle />
          <span className="rounded-lg bg-muted px-2 py-1 font-mono text-xs text-muted-foreground">v1.0</span>
        </div>
      </div>
    </aside>
  );
}
