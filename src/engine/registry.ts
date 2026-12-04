/**
 * TÊN FILE: registry.ts
 * CÔNG DỤNG: QuestionTypeRegistry — nơi đăng ký duy nhất đầy đủ 14 thể loại câu hỏi thực chiến (Plugin-First).
 *            Bọc mỗi plugin thành dạng "xóa kiểu" an toàn: tự parse câu hỏi + kiểm tra kiểu đáp án trước khi chấm.
 * PHẠM VI DÙNG: Engine validator/grader; UI tra cứu nhãn thể loại.
 */
import type { AnswerValue, BaseQuestion } from "@/types/question";
import type { QuestionTypeDefinition, RegisteredQuestionType } from "./question-type";
import { UNANSWERED_TEXT, ZERO_GRADE } from "./question-type";
import { singleChoiceType } from "./question-types/single-choice";
import { multiChoiceType } from "./question-types/multi-choice";
import { trueFalseType } from "./question-types/true-false";
import { fillBlankType } from "./question-types/fill-blank";
import { matchingType } from "./question-types/matching";
import { orderingType } from "./question-types/ordering";
import { dropdownClozeType } from "./question-types/dropdown-cloze";
import { flashcardType } from "./question-types/flashcard";
import { numericType } from "./question-types/numeric";
import { spotTheErrorType } from "./question-types/spot-the-error";
import { bucketSortType } from "./question-types/bucket-sort";
import { comparisonMatrixType } from "./question-types/comparison-matrix";
import { hotspotType } from "./question-types/hotspot";
import { parsonsBlocksType } from "./question-types/parsons-blocks";

const registry = new Map<string, RegisteredQuestionType>();

/**
 * Chuyển plugin có kiểu cụ thể thành dạng lưu trong Registry.
 * @param definition Định nghĩa plugin.
 * @returns Bản đăng ký nhận dữ liệu bất kỳ và tự bảo vệ khi dữ liệu sai kiểu.
 */
function toRegistered<Q extends BaseQuestion, A extends AnswerValue>(
  definition: QuestionTypeDefinition<Q, A>,
): RegisteredQuestionType {
  const parse = (question: BaseQuestion): Q | null => {
    const result = definition.schema.safeParse(question);
    return result.success ? result.data : null;
  };
  const withAnswer = <R>(question: BaseQuestion, answer: AnswerValue, fallback: R, fn: (q: Q, a: A) => R): R => {
    const parsed = parse(question);
    if (parsed === null || answer === null || !definition.isAnswerShape(answer)) return fallback;
    return fn(parsed, answer);
  };
  return {
    type: definition.type,
    label: definition.label,
    schema: definition.schema,
    grade: (question, answer) => withAnswer(question, answer, ZERO_GRADE, definition.grade),
    isAnswered: (question, answer) => withAnswer(question, answer, false, definition.isAnswered),
    formatAnswer: (question, answer) => withAnswer(question, answer, UNANSWERED_TEXT, definition.formatAnswer),
    formatCorrectAnswer: (question) => {
      const parsed = parse(question);
      return parsed === null ? "" : definition.formatCorrectAnswer(parsed);
    },
  };
}

/**
 * Đăng ký một thể loại câu hỏi mới (ghi đè nếu trùng type).
 * @param definition Plugin thể loại câu hỏi.
 */
export function registerQuestionType<Q extends BaseQuestion, A extends AnswerValue>(
  definition: QuestionTypeDefinition<Q, A>,
): void {
  registry.set(definition.type, toRegistered(definition));
}

/** Lấy plugin theo mã type; trả về undefined nếu chưa đăng ký. */
export function getQuestionType(type: string): RegisteredQuestionType | undefined {
  return registry.get(type);
}

/** Danh sách mã type đã đăng ký. */
export function listQuestionTypes(): string[] {
  return [...registry.keys()];
}

/** Nhãn tiếng Việt của thể loại (fallback là mã type). */
export function getQuestionTypeLabel(type: string): string {
  return registry.get(type)?.label ?? type;
}

// 4 thể loại cốt lõi
registerQuestionType(singleChoiceType);
registerQuestionType(multiChoiceType);
registerQuestionType(trueFalseType);
registerQuestionType(fillBlankType);

// 5 thể loại mở rộng
registerQuestionType(matchingType);
registerQuestionType(orderingType);
registerQuestionType(dropdownClozeType);
registerQuestionType(flashcardType);
registerQuestionType(numericType);

// 5 thể loại sáng tạo mới
registerQuestionType(spotTheErrorType);
registerQuestionType(bucketSortType);
registerQuestionType(comparisonMatrixType);
registerQuestionType(hotspotType);
registerQuestionType(parsonsBlocksType);
