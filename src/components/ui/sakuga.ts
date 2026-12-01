/**
 * TÊN FILE: sakuga.ts
 * CÔNG DỤNG: Event bus nhẹ để bất kỳ nút bấm/màn hình nào cũng có thể kích hoạt hiệu ứng Sakuga VFX
 *            (tap, confirm, wrong, celebrate) tại đúng tọa độ con trỏ chuột (x, y) mà không cần truyền props.
 * PHẠM VI DÙNG: Button, Sidebar (Rotary Wheel), Question Renderers, /session/[id], /session/[id]/report.
 */

export type SakugaIntensity = "calm" | "balanced" | "hype";
export type SakugaPreset = "tap" | "confirm" | "wrong" | "celebrate";

export interface SakugaEventDetail {
  preset: SakugaPreset;
  x: number;
  y: number;
  intensity?: SakugaIntensity;
  word?: string;
}

export const SAKUGA_EVENT_NAME = "quiz-sakuga-vfx";

/**
 * Kích hoạt một đợt hiệu ứng Sakuga VFX trên lớp Canvas toàn cục.
 * @param preset Loại hiệu ứng ('tap' | 'confirm' | 'wrong' | 'celebrate').
 * @param opts Tọa độ (x, y), cường độ gợi ý và chữ SFX manga tùy chọn.
 */
export function fireSakuga(
  preset: SakugaPreset,
  opts: Partial<Omit<SakugaEventDetail, "preset">> = {},
): void {
  if (typeof window === "undefined") return;
  const detail: SakugaEventDetail = {
    preset,
    x: opts.x ?? window.innerWidth * 0.5,
    y: opts.y ?? window.innerHeight * 0.4,
    intensity: opts.intensity,
    word: opts.word,
  };
  window.dispatchEvent(new CustomEvent<SakugaEventDetail>(SAKUGA_EVENT_NAME, { detail }));
}
