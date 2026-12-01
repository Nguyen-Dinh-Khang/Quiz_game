/**
 * TÊN FILE: Badge.tsx
 * CÔNG DỤNG: Nhãn trạng thái/Tag/Thể loại câu hỏi theo bảng token màu chuẩn.
 * PHẠM VI DÙNG: Toàn bộ giao diện Frontend.
 */
import type { HTMLAttributes } from "react";

export type BadgeTone = "neutral" | "primary" | "accent" | "success" | "destructive";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-muted text-muted-foreground border-border",
  primary: "bg-primary/15 text-primary border-primary/30",
  accent: "bg-accent/15 text-accent border-accent/30",
  success: "bg-success/15 text-success border-success/30",
  destructive: "bg-destructive/15 text-destructive border-destructive/30",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({ tone = "neutral", className = "", ...props }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONE_CLASSES[tone]} ${className}`}
      {...props}
    />
  );
}
