/**
 * TÊN FILE: bucket-sort.ts
 * CÔNG DỤNG: Plugin thể loại `bucket_sort` — phân loại từng thẻ kiến thức vào đúng nhóm/giỏ tương ứng;
 *            chấm điểm theo tỉ lệ số thẻ xếp đúng giỏ trên tổng số thẻ.
 * PHẠM VI DÙNG: Đăng ký vào QuestionTypeRegistry (engine/registry.ts).
 */
import { bucketSortSchema, type BucketSortQuestion } from "@/types/question";
import type { QuestionTypeDefinition } from "../question-type";
import { isStringRecord } from "../text";

/**
 * Chấm điểm câu hỏi `bucket_sort`.
 * @param question Dữ liệu câu hỏi `bucket_sort`.
 * @param answer Bản đồ `itemId -> bucketId` người học đã phân loại.
 * @returns Kết quả đúng/sai và điểm thành phần.
 */
function gradeBucketSort(question: BucketSortQuestion, answer: Record<string, string>) {
  const correctCount = question.items.filter((item) => answer[item.id] === item.bucketId).length;
  const isCorrect = correctCount === question.items.length;
  const score = correctCount / Math.max(1, question.items.length);
  return { isCorrect, score };
}

export const bucketSortType: QuestionTypeDefinition<BucketSortQuestion, Record<string, string>> = {
  type: "bucket_sort",
  label: "Phân loại vào giỏ",
  schema: bucketSortSchema,
  isAnswerShape: (value): value is Record<string, string> => isStringRecord(value),
  isAnswered: (question, answer) => question.items.some((item) => Boolean(answer[item.id])),
  grade: gradeBucketSort,
  formatAnswer: (question, answer) => {
    const bucketNames = new Map(question.buckets.map((b) => [b.id, b.label]));
    return question.items
      .map((item) => `${item.text} → ${bucketNames.get(answer[item.id]) ?? "Chưa xếp"}`)
      .join(" | ");
  },
  formatCorrectAnswer: (question) => {
    const bucketNames = new Map(question.buckets.map((b) => [b.id, b.label]));
    return question.items
      .map((item) => `${item.text} → ${bucketNames.get(item.bucketId) ?? item.bucketId}`)
      .join(" | ");
  },
};
