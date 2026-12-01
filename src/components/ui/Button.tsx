/**
 * TÊN FILE: Button.tsx
 * CÔNG DỤNG: Nút bấm chuẩn hóa theo Design System (primary, secondary, accent, ghost, destructive)
 *            tích hợp sẵn hiệu ứng lò xo `.sakuga-press` và tự động bắn hiệu ứng Sakuga VFX
 *            tại đúng vị trí click trên mọi nút toàn ứng dụng.
 * PHẠM VI DÙNG: Toàn bộ giao diện Frontend.
 */
"use client";

import type { ButtonHTMLAttributes, MouseEvent } from "react";
import { fireSakuga, type SakugaPreset } from "./sakuga";

export type ButtonVariant = "primary" | "secondary" | "accent" | "ghost" | "destructive";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-primary text-on-primary hover:opacity-90 border border-transparent",
  secondary: "bg-card text-foreground border border-border hover:bg-muted",
  accent: "bg-accent text-on-accent hover:opacity-90 border border-transparent",
  ghost: "bg-transparent text-foreground hover:bg-muted border border-transparent",
  destructive: "bg-destructive text-white hover:opacity-90 border border-transparent",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-10 px-3 py-1.5 text-sm rounded-lg",
  md: "min-h-11 px-4 py-2 text-sm rounded-xl",
  lg: "min-h-12 px-5 py-3 text-base rounded-xl",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Ghi đè loại hiệu ứng Sakuga VFX khi bấm nút ('none' để tắt nếu handler tự bắn riêng). */
  sakuga?: SakugaPreset | "none";
}

function defaultSakugaForVariant(variant: ButtonVariant): SakugaPreset {
  if (variant === "accent") return "confirm";
  if (variant === "destructive") return "wrong";
  return "tap";
}

export function Button({
  variant = "primary",
  size = "md",
  sakuga,
  onClick,
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  function handleClick(e: MouseEvent<HTMLButtonElement>) {
    const preset = sakuga ?? defaultSakugaForVariant(variant);
    if (preset !== "none") {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX || rect.left + rect.width / 2;
      const y = e.clientY || rect.top + rect.height / 2;
      fireSakuga(preset, {
        x,
        y,
        word: variant === "accent" ? "GOGO!" : undefined,
      });
    }
    onClick?.(e);
  }

  return (
    <button
      type={type}
      onClick={handleClick}
      className={`sakuga-press inline-flex cursor-pointer items-center justify-center gap-2 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    />
  );
}
