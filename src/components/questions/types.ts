/**
 * TÊN FILE: types.ts
 * CÔNG DỤNG: Hợp đồng props dùng chung cho mọi React Component Plugin thể loại câu hỏi.
 * PHẠM VI DÙNG: Các plugin trong src/components/questions/* và QuestionRenderer.tsx.
 */
import type { AnswerValue, Question } from "@/types/question";

export interface QuestionRendererProps<Q extends Question = Question> {
  question: Q;
  value: AnswerValue;
  onChange: (next: AnswerValue) => void;
  /** Khóa không cho sửa (ví dụ sau khi đã bấm Kiểm tra trong chế độ Practice). */
  disabled?: boolean;
  /** Hiện đáp án đúng/sai trực quan trên từng lựa chọn. */
  revealAnswer?: boolean;
  /** Seed cố định để xáo trộn đáp án ổn định trong cùng 1 phiên học. */
  shuffleSeed: string;
}
