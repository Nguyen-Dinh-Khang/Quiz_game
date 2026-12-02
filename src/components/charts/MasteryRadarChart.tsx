/**
 * TÊN FILE: MasteryRadarChart.tsx
 * CÔNG DỤNG: Biểu đồ mạng nhện (Recharts RadarChart) trực quan hóa % thành thạo theo từng chủ đề (Tag).
 * PHẠM VI DÙNG: Learning Dashboard (/).
 */
"use client";

import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { Card } from "@/components/ui/Card";
import type { TagMasteryPoint } from "@/engine/analytics";

export interface MasteryRadarChartProps {
  data: TagMasteryPoint[];
}

export function MasteryRadarChart({ data }: MasteryRadarChartProps) {
  return (
    <Card className="space-y-3">
      <div>
        <h2 className="font-heading text-base font-bold text-foreground">Mức độ thành thạo theo Chủ đề</h2>
        <p className="text-xs text-muted-foreground">Tỉ lệ % câu đúng tích lũy trên các phiên đã nộp bài</p>
      </div>

      {data.length < 3 ? (
        <div className="flex h-56 items-center justify-center rounded-xl bg-muted/40 p-4 text-center text-sm text-muted-foreground">
          Hoàn thành phiên học có ít nhất 3 chủ đề (Tag) khác nhau để hiển thị biểu đồ Radar.
        </div>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={data} cx="50%" cy="50%" outerRadius="72%">
              <PolarGrid stroke="var(--color-border)" />
              <PolarAngleAxis dataKey="tag" tick={{ fill: "var(--color-foreground)", fontSize: 12 }} />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--color-card)",
                  borderColor: "var(--color-border)",
                  borderRadius: "12px",
                  color: "var(--color-foreground)",
                }}
                formatter={(val) => [`${String(val ?? 0)}%`, "Thành thạo"]}
              />
              <Radar
                name="Thành thạo"
                dataKey="accuracyPct"
                stroke="var(--color-primary)"
                fill="var(--color-primary)"
                fillOpacity={0.28}
                isAnimationActive={false}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
