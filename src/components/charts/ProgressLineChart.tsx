/**
 * TÊN FILE: ProgressLineChart.tsx
 * CÔNG DỤNG: Biểu đồ đường (Recharts LineChart) theo dõi đường cong tiến bộ (% chính xác) qua từng phiên học.
 * PHẠM VI DÙNG: Trang Thống kê Dài hạn (/analytics).
 */
"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/ui/Card";
import type { ProgressPoint } from "@/engine/analytics";

export interface ProgressLineChartProps {
  data: ProgressPoint[];
}

export function ProgressLineChart({ data }: ProgressLineChartProps) {
  return (
    <Card className="space-y-3">
      <div>
        <h2 className="font-heading text-base font-bold text-foreground">Đường cong tiến bộ qua các phiên</h2>
        <p className="text-xs text-muted-foreground">Theo dõi sự cải thiện độ chính xác (%) theo thời gian</p>
      </div>

      {data.length === 0 ? (
        <div className="flex h-56 items-center justify-center rounded-xl bg-muted/40 p-4 text-center text-sm text-muted-foreground">
          Chưa có phiên học nào hoàn thành để vẽ biểu đồ tiến bộ.
        </div>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="dateLabel" tick={{ fill: "var(--color-muted-foreground)", fontSize: 12 }} />
              <YAxis domain={[0, 100]} unit="%" tick={{ fill: "var(--color-muted-foreground)", fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--color-card)",
                  borderColor: "var(--color-border)",
                  borderRadius: "12px",
                  color: "var(--color-foreground)",
                }}
                formatter={(val) => [`${String(val ?? 0)}%`, "Độ chính xác"]}
              />
              <Line
                type="monotone"
                dataKey="accuracyPct"
                stroke="var(--color-primary)"
                strokeWidth={2.5}
                dot={{ r: 4, fill: "var(--color-accent)", strokeWidth: 2, stroke: "var(--color-card)" }}
                activeDot={{ r: 6 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
