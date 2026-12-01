/**
 * TÊN FILE: Card.tsx
 * CÔNG DỤNG: Thẻ nội dung nền phẳng chuẩn Flat Design với viền --color-border và bo góc nhất quán.
 * PHẠM VI DÙNG: Toàn bộ giao diện Frontend.
 */
import type { HTMLAttributes } from "react";

export function Card({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-2xl border border-border bg-card p-5 text-foreground ${className}`}
      {...props}
    />
  );
}
