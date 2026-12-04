/**
 * TÊN FILE: StudyHeatmap.tsx
 * CÔNG DỤNG: Biểu đồ nhiệt hoạt động học tập 12 tuần (84 ngày) kèm chuỗi ngày học liên tiếp (Daily Streak).
 * PHẠM VI DÙNG: Learning Dashboard (/).
 */
"use client";

import { Flame } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import type { StudyHeatmapData } from "@/engine/analytics";

const LEVEL_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "bg-muted",
  1: "bg-primary/25",
  2: "bg-primary/50",
  3: "bg-primary/75",
  4: "bg-primary",
};

export interface StudyHeatmapProps {
  data: StudyHeatmapData;
}

export function StudyHeatmap({ data }: StudyHeatmapProps) {
  return (
    <Card className="flex flex-col justify-between gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-base font-bold text-foreground">Chuỗi ngày học (12 tuần gần nhất)</h2>
          <p className="text-xs text-muted-foreground">
            Tổng <span className="font-mono font-semibold text-foreground">{data.totalAnswered}</span> lượt trả lời
          </p>
        </div>
        <Badge tone={data.currentStreak > 0 ? "accent" : "neutral"}>
          <Flame className="h-3.5 w-3.5" />
          Chuỗi {data.currentStreak} ngày
        </Badge>
      </div>

      <div className="w-full pb-1">
        <div
          className="mx-auto grid w-full grid-flow-col grid-cols-12 grid-rows-7 gap-1 sm:max-w-[488px] sm:gap-x-2.5 sm:gap-y-1.5 lg:max-w-none"
          role="img"
          aria-label={`Biểu đồ nhiệt 84 ngày học gần nhất, chuỗi hiện tại ${data.currentStreak} ngày`}
        >
          {data.cells.map((cell) => (
            <div
              key={cell.date}
              title={`${cell.date}: ${cell.count} câu đã làm`}
              className={`aspect-square w-full rounded-[3px] border border-border/40 sm:rounded-[5px] ${LEVEL_CLASSES[cell.level]}`}
            />
          ))}
        </div>
      </div>

      <div className="flex items-center justify-end gap-1.5 text-[11px] text-muted-foreground">
        <span>Ít</span>
        {([0, 1, 2, 3, 4] as const).map((lvl) => (
          <span key={lvl} className={`h-3 w-3 rounded-[2px] ${LEVEL_CLASSES[lvl]}`} />
        ))}
        <span>Nhiều</span>
      </div>
    </Card>
  );
}
