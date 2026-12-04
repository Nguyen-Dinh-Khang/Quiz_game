/**
 * TÊN FILE: SakugaCanvas.tsx
 * CÔNG DỤNG: Lớp Canvas Sakuga VFX toàn cục phong cách anime 2 tông màu (Education Teal & Amber) có viền mực
 *            sắc nét: double shockwave ring, cel-shaded smoke puffs, explosive shards, radial speed-lines,
 *            4-point kira stars, diagonal slash và chữ SFX manga (PON!, KACHI!, DON!, SHU!, GOGO!).
 *            Tự động hạ về `calm` trong chế độ Thi thử (Exam) và tôn trọng prefers-reduced-motion.
 * PHẠM VI DÙNG: Gắn 1 lần duy nhất trong AppShell.tsx.
 */
"use client";

import { useEffect, useRef } from "react";
import { SAKUGA_EVENT_NAME, type SakugaEventDetail, type SakugaIntensity } from "./sakuga";

interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  life: number;
  maxLife: number;
  fill: string;
  stroke: string;
}

interface Puff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rMax: number;
  life: number;
  maxLife: number;
  fill: string;
  stroke: string;
}

interface KiraStar {
  x: number;
  y: number;
  size: number;
  life: number;
  maxLife: number;
  fill: string;
}

interface RingWave {
  x: number;
  y: number;
  r0: number;
  rMax: number;
  strokeW: number;
  life: number;
  maxLife: number;
  color: string;
}

interface SpeedTick {
  x: number;
  y: number;
  angle: number;
  dist: number;
  len: number;
  life: number;
  maxLife: number;
  color: string;
}

interface SlashLine {
  x: number;
  y: number;
  angle: number;
  len: number;
  life: number;
  maxLife: number;
  color: string;
}

interface MangaWord {
  text: string;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  fill: string;
}

const VFX_STORAGE_KEY = "quiz_mastery_vfx_pref";

function resolveIntensity(requested?: SakugaIntensity): SakugaIntensity | "off" {
  if (typeof window === "undefined") return "off";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "off";
  const pref = window.localStorage.getItem(VFX_STORAGE_KEY);
  if (pref === "off") return "off";
  if (pref === "calm" || pref === "balanced" || pref === "hype") return pref;
  // Mặc định ưu tiên 'hype' bùng nổ cho thao tác UI/Quiz (trừ khi caller yêu cầu 'calm' cho Exam)
  return requested ?? "hype";
}

function drawFourPointStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) {
  if (r <= 0.5) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.26;
    const a = (i * Math.PI) / 4;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = "#134e4a";
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
}

export function SakugaCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const shards: Shard[] = [];
    const puffs: Puff[] = [];
    const kiras: KiraStar[] = [];
    const rings: RingWave[] = [];
    const ticks: SpeedTick[] = [];
    const slashes: SlashLine[] = [];
    const words: MangaWord[] = [];

    let rafId = 0;
    let lastMs = 0;

    function syncSize(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w, h };
    }

    function spawnEffect(detail: SakugaEventDetail) {
      const mode = resolveIntensity(detail.intensity);
      if (mode === "off") return;

      const { preset, x, y } = detail;
      const ink = "#134e4a";
      const teal = "#0d9488";
      const mint = "#2dd4bf";
      const amber = "#f59e0b";
      const lightPuff = "#ccfbf1";
      const red = "#ef4444";

      if (mode === "calm") {
        // Chế độ Exam (calm): chỉ hiện vòng sáng gọn khi confirm, không gây mất tập trung
        if (preset === "confirm" || preset === "celebrate") {
          rings.push({ x, y, r0: 10, rMax: 50, strokeW: 3, life: 0, maxLife: 0.28, color: teal });
        }
        return;
      }

      const isHype = mode === "hype";
      const mult = isHype ? 1.35 : 1;

      if (preset === "tap") {
        // Tap bùng nổ rõ rệt ngay dưới con trỏ chuột: double ring + speedlines + shards + 2 kira
        rings.push({ x, y, r0: 8, rMax: 62 * mult, strokeW: 5, life: 0, maxLife: 0.3, color: teal });
        rings.push({ x, y, r0: 4, rMax: 42 * mult, strokeW: 3, life: 0, maxLife: 0.24, color: amber });

        const tickCount = isHype ? 12 : 8;
        for (let i = 0; i < tickCount; i += 1) {
          const angle = (Math.PI * 2 * i) / tickCount + (Math.random() - 0.5) * 0.2;
          ticks.push({
            x,
            y,
            angle,
            dist: 14,
            len: 26 * mult,
            life: 0,
            maxLife: 0.28,
            color: i % 2 === 0 ? teal : amber,
          });
        }

        const shardCount = isHype ? 10 : 6;
        for (let i = 0; i < shardCount; i += 1) {
          const a = (Math.PI * 2 * i) / shardCount + Math.random() * 0.4;
          const sp = 160 + Math.random() * 180;
          shards.push({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 50,
            size: 7 + Math.random() * 5,
            rot: Math.random() * Math.PI,
            vrot: (Math.random() - 0.5) * 14,
            life: 0,
            maxLife: 0.38,
            fill: i % 2 === 0 ? amber : mint,
            stroke: ink,
          });
        }

        for (let i = 0; i < 2; i += 1) {
          const a = Math.random() * Math.PI * 2;
          kiras.push({
            x: x + Math.cos(a) * 34,
            y: y + Math.sin(a) * 34,
            size: 13 + Math.random() * 5,
            life: 0,
            maxLife: 0.38,
            fill: i === 0 ? amber : mint,
          });
        }
        return;
      }

      if (preset === "wrong") {
        slashes.push({ x, y, angle: -0.58, len: 165 * mult, life: 0, maxLife: 0.32, color: red });
        slashes.push({ x, y, angle: 0.58, len: 140 * mult, life: 0, maxLife: 0.28, color: amber });
        rings.push({ x, y, r0: 10, rMax: 78 * mult, strokeW: 5.5, life: 0, maxLife: 0.32, color: red });
        for (let i = 0; i < 14; i += 1) {
          const a = Math.random() * Math.PI * 2;
          const sp = 180 + Math.random() * 220;
          shards.push({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 60,
            size: 9 + Math.random() * 6,
            rot: Math.random() * Math.PI,
            vrot: (Math.random() - 0.5) * 16,
            life: 0,
            maxLife: 0.48,
            fill: i % 2 === 0 ? red : amber,
            stroke: ink,
          });
        }
        words.push({
          text: detail.word ?? "SHU!",
          x,
          y: y - 34,
          life: 0,
          maxLife: 0.62,
          fill: red,
        });
        return;
      }

      // confirm & celebrate — Bùng nổ toàn diện kiểu anime sakuga
      const isCelebrate = preset === "celebrate";
      const rOuter = (isCelebrate ? 165 : 105) * mult;
      rings.push({ x, y, r0: 12, rMax: rOuter, strokeW: isCelebrate ? 9 : 6.5, life: 0, maxLife: 0.42, color: amber });
      rings.push({ x, y, r0: 6, rMax: rOuter * 0.72, strokeW: 4.5, life: 0, maxLife: 0.34, color: teal });

      // Cel-shaded comic smoke puffs bung ra xung quanh
      const puffCount = isCelebrate ? 10 : 6;
      for (let i = 0; i < puffCount; i += 1) {
        const a = (Math.PI * 2 * i) / puffCount + Math.random() * 0.3;
        const sp = (isCelebrate ? 170 : 110) + Math.random() * 90;
        puffs.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 25,
          rMax: (isCelebrate ? 22 : 16) + Math.random() * 8,
          life: 0,
          maxLife: isCelebrate ? 0.52 : 0.4,
          fill: i % 2 === 0 ? lightPuff : "#fef3c7",
          stroke: ink,
        });
      }

      // Radial speed-lines
      const tickCount = isCelebrate ? 18 : 12;
      for (let i = 0; i < tickCount; i += 1) {
        const angle = (Math.PI * 2 * i) / tickCount;
        ticks.push({
          x,
          y,
          angle,
          dist: 18,
          len: (isCelebrate ? 44 : 30) * mult,
          life: 0,
          maxLife: 0.34,
          color: i % 2 === 0 ? teal : amber,
        });
      }

      // Explosive angular shards
      const shardCount = isCelebrate ? 34 : 20;
      const palette = [teal, amber, mint];
      for (let i = 0; i < shardCount; i += 1) {
        const a = (Math.PI * 2 * i) / shardCount + (Math.random() - 0.5) * 0.35;
        const sp = (isCelebrate ? 290 : 210) + Math.random() * 240;
        shards.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - (isCelebrate ? 120 : 75),
          size: (isCelebrate ? 12 : 9) + Math.random() * 6,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 14,
          life: 0,
          maxLife: isCelebrate ? 0.7 : 0.52,
          fill: palette[i % palette.length],
          stroke: ink,
        });
      }

      // Kira 4-point stars
      const kiraCount = isCelebrate ? 8 : 5;
      for (let i = 0; i < kiraCount; i += 1) {
        const a = (Math.PI * 2 * i) / kiraCount + 0.3;
        const dist = (isCelebrate ? 45 : 32) + Math.random() * 55;
        kiras.push({
          x: x + Math.cos(a) * dist,
          y: y + Math.sin(a) * dist,
          size: (isCelebrate ? 18 : 14) + Math.random() * 7,
          life: 0,
          maxLife: 0.54,
          fill: i % 2 === 0 ? amber : mint,
        });
      }

      const wordText = detail.word ?? (isCelebrate ? "DON!" : "KACHI!");
      if (wordText) {
        words.push({
          text: wordText,
          x,
          y: y - 38,
          life: 0,
          maxLife: 0.68,
          fill: isCelebrate ? amber : teal,
        });
      }
    }

    function stepFrame(nowMs: number) {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = 0;
        return;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        rafId = 0;
        return;
      }

      const dt = lastMs ? Math.max(0, Math.min(0.05, (nowMs - lastMs) / 1000)) : 0.016;
      lastMs = nowMs;
      const { w, h } = syncSize(canvas, ctx);
      ctx.clearRect(0, 0, w, h);

      // 1. Cel-shaded Smoke Puffs (pop up fast then shrink cleanly to 0)
      for (let i = puffs.length - 1; i >= 0; i -= 1) {
        const pf = puffs[i];
        pf.life += dt;
        if (pf.life >= pf.maxLife) {
          puffs.splice(i, 1);
          continue;
        }
        pf.x += pf.vx * dt;
        pf.y += pf.vy * dt;
        pf.vx *= 0.92;
        pf.vy *= 0.92;
        const p = pf.life / pf.maxLife;
        const r = p < 0.25 ? pf.rMax * (p / 0.25) : pf.rMax * (1 - (p - 0.25) / 0.75);
        if (r > 0.8) {
          ctx.beginPath();
          ctx.arc(pf.x, pf.y, r, 0, Math.PI * 2);
          ctx.fillStyle = pf.fill;
          ctx.fill();
          ctx.strokeStyle = pf.stroke;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      // 2. Rings
      for (let i = rings.length - 1; i >= 0; i -= 1) {
        const rg = rings[i];
        rg.life += dt;
        if (rg.life >= rg.maxLife) {
          rings.splice(i, 1);
          continue;
        }
        const p = rg.life / rg.maxLife;
        const r = rg.r0 + (rg.rMax - rg.r0) * (1 - (1 - p) ** 3);
        const lw = Math.max(0.6, rg.strokeW * (1 - p));
        if (r > 0) {
          ctx.beginPath();
          ctx.arc(rg.x, rg.y, r, 0, Math.PI * 2);
          ctx.strokeStyle = rg.color;
          ctx.lineWidth = lw;
          ctx.stroke();
        }
      }

      // 3. Speed Ticks
      for (let i = ticks.length - 1; i >= 0; i -= 1) {
        const tk = ticks[i];
        tk.life += dt;
        if (tk.life >= tk.maxLife) {
          ticks.splice(i, 1);
          continue;
        }
        const p = tk.life / tk.maxLife;
        const d0 = tk.dist + p * 42;
        const len = tk.len * (1 - p);
        ctx.beginPath();
        ctx.moveTo(tk.x + Math.cos(tk.angle) * d0, tk.y + Math.sin(tk.angle) * d0);
        ctx.lineTo(tk.x + Math.cos(tk.angle) * (d0 + len), tk.y + Math.sin(tk.angle) * (d0 + len));
        ctx.strokeStyle = tk.color;
        ctx.lineWidth = Math.max(1.2, 4.2 * (1 - p));
        ctx.lineCap = "round";
        ctx.stroke();
      }

      // 4. Slashes
      for (let i = slashes.length - 1; i >= 0; i -= 1) {
        const sl = slashes[i];
        sl.life += dt;
        if (sl.life >= sl.maxLife) {
          slashes.splice(i, 1);
          continue;
        }
        const p = sl.life / sl.maxLife;
        const halfLen = (sl.len / 2) * (1 - p * 0.35);
        ctx.beginPath();
        ctx.moveTo(sl.x - Math.cos(sl.angle) * halfLen, sl.y - Math.sin(sl.angle) * halfLen);
        ctx.lineTo(sl.x + Math.cos(sl.angle) * halfLen, sl.y + Math.sin(sl.angle) * halfLen);
        ctx.strokeStyle = sl.color;
        ctx.lineWidth = Math.max(1, 8 * (1 - p));
        ctx.lineCap = "round";
        ctx.stroke();
      }

      // 5. Shards
      for (let i = shards.length - 1; i >= 0; i -= 1) {
        const sh = shards[i];
        sh.life += dt;
        if (sh.life >= sh.maxLife) {
          shards.splice(i, 1);
          continue;
        }
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;
        sh.vy += 520 * dt;
        sh.rot += sh.vrot * dt;
        const s = sh.size * (1 - sh.life / sh.maxLife);
        if (s > 0.6) {
          ctx.save();
          ctx.translate(sh.x, sh.y);
          ctx.rotate(sh.rot);
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.lineTo(s * 0.9, s * 0.8);
          ctx.lineTo(-s * 0.9, s * 0.8);
          ctx.closePath();
          ctx.fillStyle = sh.fill;
          ctx.fill();
          ctx.strokeStyle = sh.stroke;
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.restore();
        }
      }

      // 6. Kira 4-point anime stars
      for (let i = kiras.length - 1; i >= 0; i -= 1) {
        const kr = kiras[i];
        kr.life += dt;
        if (kr.life >= kr.maxLife) {
          kiras.splice(i, 1);
          continue;
        }
        const p = kr.life / kr.maxLife;
        const scale = p < 0.3 ? p / 0.3 : 1 - (p - 0.3) / 0.7;
        drawFourPointStar(ctx, kr.x, kr.y, kr.size * Math.max(0, scale), kr.fill);
      }

      // 7. Manga SFX Words
      for (let i = words.length - 1; i >= 0; i -= 1) {
        const wd = words[i];
        wd.life += dt;
        if (wd.life >= wd.maxLife) {
          words.splice(i, 1);
          continue;
        }
        const p = wd.life / wd.maxLife;
        const scale = p < 0.18 ? 0.35 + (p / 0.18) * 1.0 : p < 0.75 ? 1.15 : Math.max(0, 1.15 * (1 - (p - 0.75) / 0.25));
        const lift = p * 34;
        ctx.save();
        ctx.translate(wd.x, wd.y - lift);
        ctx.rotate(-0.15);
        ctx.scale(scale, scale);
        ctx.font = "900 28px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = 6.5;
        ctx.strokeStyle = "#ffffff";
        ctx.strokeText(wd.text, 0, 0);
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#134e4a";
        ctx.strokeText(wd.text, 0, 0);
        ctx.fillStyle = wd.fill;
        ctx.fillText(wd.text, 0, 0);
        ctx.restore();
      }

      const hasActive =
        puffs.length > 0 ||
        rings.length > 0 ||
        ticks.length > 0 ||
        slashes.length > 0 ||
        shards.length > 0 ||
        kiras.length > 0 ||
        words.length > 0;

      if (hasActive) {
        rafId = window.requestAnimationFrame(stepFrame);
      } else {
        rafId = 0;
        lastMs = 0;
        ctx.clearRect(0, 0, w, h);
      }
    }

    function handleEvent(e: Event) {
      const custom = e as CustomEvent<SakugaEventDetail>;
      if (!custom.detail) return;
      spawnEffect(custom.detail);
      if (!rafId) {
        lastMs = performance.now();
        rafId = window.requestAnimationFrame(stepFrame);
      }
    }

    window.addEventListener(SAKUGA_EVENT_NAME, handleEvent);
    return () => {
      window.removeEventListener(SAKUGA_EVENT_NAME, handleEvent);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
    />
  );
}
