/**
 * TÊN FILE: analytics.ts
 * CÔNG DỤNG: Các hàm thuần tổng hợp dữ liệu biểu đồ cho Learning Dashboard (/) và Thống kê dài hạn (/analytics):
 *            Study Heatmap + Daily Streak, Mastery Radar theo Tag, Progress Line Series và Top chủ đề yếu.
 * PHẠM VI DÙNG: Tầng Engine, hooks/useAnalytics.ts, trang / và /analytics.
 */
import { decodeMixedQuestionKey, MIXED_DECK_ID } from "@/engine/mistake";
import type { Deck } from "@/types/deck";
import type { StudyMode, StudySession } from "@/types/session";

/** Dạng chiếu mỏng (Projection) của Deck chỉ chứa thông tin cần thiết cho thống kê. */
export interface AnalyticsDeckMeta {
  id: string;
  title: string;
  questions: Array<{ id: string; tags?: string[] }>;
}

export interface HeatmapCell {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface StudyHeatmapData {
  cells: HeatmapCell[];
  currentStreak: number;
  totalAnswered: number;
}

export interface TagMasteryPoint {
  tag: string;
  correct: number;
  total: number;
  accuracyPct: number;
}

export interface RetrySessionPoint {
  id: string;
  dateLabel: string;
  timeLabel: string;
  isoDate: string;
  mode: StudyMode;
  accuracyPct: number;
  totalQuestions: number;
  correctCount: number;
  totalTimeSec: number;
}

export interface ProgressPoint {
  id: string;
  dateLabel: string;
  isoDate: string;
  deckTitle: string;
  mode: StudyMode;
  accuracyPct: number;
  totalQuestions: number;
  correctCount: number;
  totalTimeSec: number;
  retrySessions: RetrySessionPoint[];
}

const MS_PER_DAY = 86_400_000;

function toUtcDateKey(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "";
  return new Date(ms).toISOString().slice(0, 10);
}

function toHeatLevel(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  if (count <= 3) return 1;
  if (count <= 8) return 2;
  if (count <= 15) return 3;
  return 4;
}

/**
 * Tổng hợp dữ liệu Study Heatmap trong `days` ngày gần nhất và tính chuỗi ngày học liên tiếp.
 * @param sessions Danh sách phiên học.
 * @param days Số ngày hiển thị (mặc định 84 ngày = 12 tuần).
 * @param referenceIso Ngày mốc (mặc định hiện tại).
 * @returns Mảng ô ngày, currentStreak và tổng câu đã trả lời.
 */
export function buildStudyHeatmap(
  sessions: StudySession[],
  days = 84,
  referenceIso = new Date().toISOString(),
): StudyHeatmapData {
  const countByDate = new Map<string, number>();
  let totalAnswered = 0;

  for (const session of sessions) {
    const day = toUtcDateKey(session.completedAt ?? session.updatedAt ?? session.startedAt);
    if (!day) continue;
    const answered = session.answers.filter((a) => a.userAnswer !== null || a.answeredAt !== null).length;
    if (answered > 0) {
      countByDate.set(day, (countByDate.get(day) ?? 0) + answered);
      totalAnswered += answered;
    }
  }

  const refMs = Date.parse(referenceIso);
  const endDateMs = Number.isNaN(refMs) ? Date.now() : refMs;
  const cells: HeatmapCell[] = [];

  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const key = new Date(endDateMs - offset * MS_PER_DAY).toISOString().slice(0, 10);
    const count = countByDate.get(key) ?? 0;
    cells.push({ date: key, count, level: toHeatLevel(count) });
  }

  // Tính chuỗi ngày liên tiếp từ hôm nay (hoặc hôm qua nếu hôm nay chưa học)
  let currentStreak = 0;
  let cursor = cells.length - 1;
  if (cursor >= 0 && cells[cursor].count === 0) {
    cursor -= 1;
  }
  while (cursor >= 0 && cells[cursor].count > 0) {
    currentStreak += 1;
    cursor -= 1;
  }

  return { cells, currentStreak, totalAnswered };
}

/**
 * Tạo bảng tra cứu O(1) từ `${deckId}::${questionId}` sang danh sách tags của câu hỏi
 * để tránh quét tuyến tính `questions.find()` trong vòng lặp lồng nhau.
 */
function buildQuestionTagsIndex(decks: readonly AnalyticsDeckMeta[]): Map<string, string[]> {
  const index = new Map<string, string[]>();
  for (const deck of decks) {
    for (const q of deck.questions) {
      if (q.tags && q.tags.length > 0) {
        index.set(`${deck.id}::${q.id}`, q.tags);
      }
    }
  }
  return index;
}

function resolveTagsForSession(
  session: StudySession,
  questionKey: string,
  tagsIndex: Map<string, string[]>,
): string[] {
  if (session.deckId === MIXED_DECK_ID) {
    const decoded = decodeMixedQuestionKey(questionKey);
    if (!decoded) return [];
    return tagsIndex.get(`${decoded.deckId}::${decoded.questionId}`) ?? [];
  }
  return tagsIndex.get(`${session.deckId}::${questionKey}`) ?? [];
}

function aggregateByTag(sessions: StudySession[], decks: readonly AnalyticsDeckMeta[]): TagMasteryPoint[] {
  const tagsIndex = buildQuestionTagsIndex(decks);
  const stats = new Map<string, { correct: number; total: number }>();

  for (const session of sessions) {
    if (session.status !== "completed") continue;
    for (const ans of session.answers) {
      const tags = resolveTagsForSession(session, ans.questionId, tagsIndex);
      for (const tag of tags) {
        const entry = stats.get(tag) ?? { correct: 0, total: 0 };
        entry.total += 1;
        if (ans.isCorrect) entry.correct += 1;
        stats.set(tag, entry);
      }
    }
  }

  return [...stats.entries()].map(([tag, s]) => ({
    tag,
    correct: s.correct,
    total: s.total,
    accuracyPct: Math.round((s.correct / s.total) * 100),
  }));
}

/**
 * Dữ liệu cho biểu đồ Mastery Radar theo Tag (tối đa 8 Tag có nhiều lượt làm nhất).
 * @param sessions Danh sách phiên học.
 * @param decks Danh sách bộ đề (hoặc bản chiếu mỏng AnalyticsDeckMeta).
 * @returns Mảng TagMasteryPoint.
 */
export function buildMasteryRadar(
  sessions: StudySession[],
  decks: readonly (Deck | AnalyticsDeckMeta)[],
  maxTags = 8,
): TagMasteryPoint[] {
  return aggregateByTag(sessions, decks)
    .sort((a, b) => b.total - a.total)
    .slice(0, maxTags);
}

/**
 * Xếp hạng Top chủ đề yếu nhất (độ chính xác tăng dần).
 * @param sessions Danh sách phiên học.
 * @param decks Danh sách bộ đề (hoặc bản chiếu mỏng AnalyticsDeckMeta).
 * @returns Mảng TagMasteryPoint yếu nhất lên đầu.
 */
export function buildWeakestTopics(
  sessions: StudySession[],
  decks: readonly (Deck | AnalyticsDeckMeta)[],
  limit = 6,
): TagMasteryPoint[] {
  return aggregateByTag(sessions, decks)
    .sort((a, b) => a.accuracyPct - b.accuracyPct || b.total - a.total)
    .slice(0, limit);
}

function formatShortDate(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate.slice(0, 10);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function formatShortTime(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return "";
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function toRetrySessionPoint(session: StudySession): RetrySessionPoint {
  const isoDate = session.completedAt ?? session.startedAt;
  return {
    id: session.id,
    dateLabel: formatShortDate(isoDate),
    timeLabel: formatShortTime(isoDate),
    isoDate,
    mode: session.mode,
    accuracyPct: Math.round((session.summary?.accuracy ?? 0) * 100),
    totalQuestions: session.summary?.totalQuestions ?? session.questionOrder.length,
    correctCount: session.summary?.correctCount ?? 0,
    totalTimeSec: Math.round((session.summary?.totalTimeMs ?? 0) / 1000),
  };
}

/**
 * Chuỗi tiến bộ theo thời gian cho Line Chart, Orbital Timeline và Lịch sử phiên học.
 * Các phiên "Làm lại câu sai" (có `parentSessionId` hợp lệ) được gom vào `retrySessions` của phiên gốc.
 * @param sessions Danh sách phiên học.
 * @param decks Danh sách bộ đề (hoặc bản chiếu mỏng AnalyticsDeckMeta).
 * @returns Danh sách ProgressPoint sắp xếp theo thời gian hoàn thành tăng dần.
 */
export function buildProgressSeries(
  sessions: StudySession[],
  decks: readonly (Deck | AnalyticsDeckMeta)[],
): ProgressPoint[] {
  const deckTitleById = new Map(decks.map((d) => [d.id, d.title]));
  const completed = sessions
    .filter((s) => s.status === "completed" && s.summary !== null)
    .sort((a, b) => (a.completedAt ?? a.startedAt).localeCompare(b.completedAt ?? b.startedAt));

  const completedIds = new Set(completed.map((s) => s.id));
  const retriesByParent = new Map<string, RetrySessionPoint[]>();
  const mainSessions: StudySession[] = [];

  for (const s of completed) {
    if (s.parentSessionId && completedIds.has(s.parentSessionId)) {
      const list = retriesByParent.get(s.parentSessionId) ?? [];
      list.push(toRetrySessionPoint(s));
      retriesByParent.set(s.parentSessionId, list);
    } else {
      mainSessions.push(s);
    }
  }

  return mainSessions.map((s) => {
    const isoDate = s.completedAt ?? s.startedAt;
    const deckTitle =
      s.deckId === MIXED_DECK_ID
        ? "Mistake Blitz (Tổng hợp)"
        : (deckTitleById.get(s.deckId) ?? "Bộ đề đã xóa");
    return {
      id: s.id,
      dateLabel: formatShortDate(isoDate),
      isoDate,
      deckTitle,
      mode: s.mode,
      accuracyPct: Math.round((s.summary?.accuracy ?? 0) * 100),
      totalQuestions: s.summary?.totalQuestions ?? s.questionOrder.length,
      correctCount: s.summary?.correctCount ?? 0,
      totalTimeSec: Math.round((s.summary?.totalTimeMs ?? 0) / 1000),
      retrySessions: retriesByParent.get(s.id) ?? [],
    };
  });
}
