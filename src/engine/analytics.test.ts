/**
 * TÊN FILE: analytics.test.ts
 * CÔNG DỤNG: Kiểm thử các hàm tổng hợp dữ liệu biểu đồ: Study Heatmap + Streak, Mastery Radar theo Tag,
 *            Progress Line Series và xếp hạng Top chủ đề yếu nhất.
 * PHẠM VI DÙNG: Tầng Engine (engine/analytics.ts) cho Dashboard (/) và Thống kê (/analytics).
 */
import { describe, expect, it } from "vitest";
import { buildMasteryRadar, buildProgressSeries, buildStudyHeatmap, buildWeakestTopics } from "./analytics";
import type { Deck } from "@/types/deck";
import type { StudySession } from "@/types/session";

const DECK: Deck = {
  id: "d1",
  schemaVersion: "1.0",
  title: "Bộ đề CS",
  description: "",
  subject: "CS",
  tags: ["HTTP", "SQL"],
  questions: [
    { id: "q1", type: "true_false", prompt: "1", answer: true, tags: ["HTTP"] },
    { id: "q2", type: "true_false", prompt: "2", answer: true, tags: ["SQL"] },
  ],
  defaultTimeLimitSec: null,
  shuffleQuestions: false,
  isPublic: false,
  shareCode: null,
  createdAt: "2026-11-29T00:00:00.000Z",
  updatedAt: "2026-11-29T00:00:00.000Z",
  deletedAt: null,
};

function makeCompletedSession(id: string, dayIso: string, q1Correct: boolean, q2Correct: boolean): StudySession {
  const correctCount = Number(q1Correct) + Number(q2Correct);
  return {
    id,
    deckId: "d1",
    mode: "practice",
    status: "completed",
    questionOrder: ["q1", "q2"],
    answers: [
      {
        questionId: "q1",
        userAnswer: q1Correct,
        isCorrect: q1Correct,
        score: q1Correct ? 1 : 0,
        timeSpentMs: 2000,
        confidence: "sure",
        isFlagged: false,
        answeredAt: dayIso,
      },
      {
        questionId: "q2",
        userAnswer: q2Correct,
        isCorrect: q2Correct,
        score: q2Correct ? 1 : 0,
        timeSpentMs: 3000,
        confidence: "unsure",
        isFlagged: false,
        answeredAt: dayIso,
      },
    ],
    summary: {
      totalQuestions: 2,
      correctCount,
      accuracy: correctCount / 2,
      totalScore: correctCount,
      totalTimeMs: 5000,
      avgTimeMs: 2500,
    },
    startedAt: dayIso,
    completedAt: dayIso,
    updatedAt: dayIso,
    deletedAt: null,
  };
}

const S1 = makeCompletedSession("s1", "2026-11-30T10:00:00.000Z", true, false);
const S2 = makeCompletedSession("s2", "2026-12-01T09:00:00.000Z", true, true);

describe("buildStudyHeatmap", () => {
  it("tổng hợp số câu theo ngày và tính đúng chuỗi ngày học liên tiếp (streak)", () => {
    const result = buildStudyHeatmap([S1, S2], 7, "2026-12-01T12:00:00.000Z");
    expect(result.cells).toHaveLength(7);
    expect(result.currentStreak).toBe(2);
    const today = result.cells[result.cells.length - 1];
    expect(today.date).toBe("2026-12-01");
    expect(today.count).toBe(2);
    expect(today.level).toBeGreaterThan(0);
  });

  it("trả về streak = 0 khi không có phiên nào", () => {
    const result = buildStudyHeatmap([], 7, "2026-12-01T12:00:00.000Z");
    expect(result.currentStreak).toBe(0);
    expect(result.totalAnswered).toBe(0);
  });
});

describe("buildMasteryRadar & buildWeakestTopics", () => {
  it("tính đúng % thành thạo từng Tag và xếp chủ đề yếu nhất lên đầu", () => {
    const radar = buildMasteryRadar([S1, S2], [DECK]);
    expect(radar).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ tag: "HTTP", accuracyPct: 100, total: 2 }),
        expect.objectContaining({ tag: "SQL", accuracyPct: 50, total: 2 }),
      ]),
    );
    const weakest = buildWeakestTopics([S1, S2], [DECK]);
    expect(weakest[0].tag).toBe("SQL");
    expect(weakest[0].accuracyPct).toBe(50);
  });
});

describe("buildProgressSeries", () => {
  it("sắp xếp các phiên hoàn thành theo thời gian tăng dần để vẽ đường tiến bộ", () => {
    const series = buildProgressSeries([S2, S1], [DECK]);
    expect(series.map((p) => p.id)).toEqual(["s1", "s2"]);
    expect(series[0].accuracyPct).toBe(50);
    expect(series[1].accuracyPct).toBe(100);
  });
});
