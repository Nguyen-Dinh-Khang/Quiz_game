/**
 * TÊN FILE: validator.ts
 * CÔNG DỤNG: Zod JSON Validator cho file bộ đề `schemaVersion: "1.0"`. Kiểm tra header (schemaVersion, meta),
 *            sau đó validate từng câu bằng schema của plugin trong Registry và trả về danh sách lỗi thân thiện
 *            chỉ rõ câu số mấy, trường nào sai/thiếu.
 * PHẠM VI DÙNG: Trình nạp JSON ở /library (qua storage/deck-import.ts) và Quiz Studio.
 */
import type { z } from "zod";
import { deckFileHeaderSchema, type ValidatedDeckFile } from "@/types/deck";
import type { Question } from "@/types/question";
import { getQuestionType, listQuestionTypes } from "./registry";

export interface ValidationIssue {
  /** Số thứ tự câu (bắt đầu từ 1); null nếu là lỗi cấu trúc chung. */
  questionNumber: number | null;
  questionId?: string;
  /** Đường dẫn trường, ví dụ "options.0.text" */
  path: string;
  message: string;
}

export type ValidationResult = { ok: true; data: ValidatedDeckFile } | { ok: false; errors: ValidationIssue[] };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Câu hỏi đã qua schema của plugin đã đăng ký trong Registry. */
function isRegisteredQuestion(value: unknown): value is Question {
  return isRecord(value) && typeof value.id === "string" && typeof value.type === "string" && getQuestionType(value.type) !== undefined;
}

function mapZodIssues(issues: z.core.$ZodIssue[], questionNumber: number | null, questionId?: string): ValidationIssue[] {
  return issues.map((issue) => ({
    questionNumber,
    questionId,
    path: issue.path.map(String).join("."),
    message: issue.message,
  }));
}

/** Parse chuỗi JSON an toàn; trả về lỗi thân thiện nếu sai cú pháp. */
function parseJsonInput(input: unknown): { value: unknown } | { error: ValidationIssue } {
  if (typeof input !== "string") return { value: input };
  try {
    return { value: JSON.parse(input) as unknown };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return { error: { questionNumber: null, path: "", message: `JSON không hợp lệ: ${detail}` } };
  }
}

/**
 * Validate 1 câu hỏi theo plugin tương ứng.
 * @param raw Dữ liệu câu hỏi thô.
 * @param index Vị trí trong mảng (bắt đầu từ 0).
 * @returns Câu hỏi hợp lệ hoặc danh sách lỗi.
 */
function validateQuestion(raw: unknown, index: number): { question: Question } | { errors: ValidationIssue[] } {
  const questionNumber = index + 1;
  if (!isRecord(raw)) {
    return { errors: [{ questionNumber, path: "", message: "Câu hỏi phải là một object JSON" }] };
  }
  const questionId = typeof raw.id === "string" ? raw.id : undefined;
  const type = typeof raw.type === "string" ? raw.type : "";
  const plugin = getQuestionType(type);
  if (!plugin) {
    const supported = listQuestionTypes().join(", ");
    const message = type ? `Thể loại "${type}" chưa được hỗ trợ (hỗ trợ: ${supported})` : `Thiếu "type" (hỗ trợ: ${supported})`;
    return { errors: [{ questionNumber, questionId, path: "type", message }] };
  }
  const result = plugin.schema.safeParse(raw);
  if (!result.success) return { errors: mapZodIssues(result.error.issues, questionNumber, questionId) };
  if (!isRegisteredQuestion(result.data)) {
    return { errors: [{ questionNumber, questionId, path: "", message: "Câu hỏi không hợp lệ" }] };
  }
  return { question: result.data };
}

/** Phát hiện id câu hỏi bị trùng (báo ở lần xuất hiện thứ 2 trở đi). */
function findDuplicateIds(questions: Question[], positions: number[]): ValidationIssue[] {
  const seen = new Set<string>();
  const issues: ValidationIssue[] = [];
  questions.forEach((q, i) => {
    if (seen.has(q.id)) {
      issues.push({ questionNumber: positions[i] + 1, questionId: q.id, path: "id", message: `id "${q.id}" bị trùng với câu khác` });
    }
    seen.add(q.id);
  });
  return issues;
}

/**
 * Validate toàn bộ file bộ đề.
 * @param input Chuỗi JSON hoặc object đã parse.
 * @returns `{ ok: true, data }` nếu hợp lệ, ngược lại `{ ok: false, errors }`.
 */
export function validateDeckJson(input: unknown): ValidationResult {
  const parsed = parseJsonInput(input);
  if ("error" in parsed) return { ok: false, errors: [parsed.error] };
  if (!isRecord(parsed.value)) {
    return { ok: false, errors: [{ questionNumber: null, path: "", message: "Nội dung gốc phải là một object JSON" }] };
  }

  const header = deckFileHeaderSchema.safeParse(parsed.value);
  const errors: ValidationIssue[] = header.success ? [] : mapZodIssues(header.error.issues, null);
  const rawQuestions = Array.isArray(parsed.value.questions) ? parsed.value.questions : [];

  const questions: Question[] = [];
  const positions: number[] = [];
  rawQuestions.forEach((raw: unknown, index: number) => {
    const result = validateQuestion(raw, index);
    if ("errors" in result) {
      errors.push(...result.errors);
      return;
    }
    questions.push(result.question);
    positions.push(index);
  });
  errors.push(...findDuplicateIds(questions, positions));

  if (!header.success || errors.length > 0) return { ok: false, errors };
  return { ok: true, data: { schemaVersion: "1.0", meta: header.data.meta, questions } };
}

/** Định dạng 1 lỗi thành câu thông báo tiếng Việt. */
export function formatValidationIssue(issue: ValidationIssue): string {
  const field = issue.path ? `Trường "${issue.path}": ` : "";
  if (issue.questionNumber === null) return `${field}${issue.message}`;
  const id = issue.questionId ? ` (id: ${issue.questionId})` : "";
  return `Câu ${issue.questionNumber}${id} • ${field}${issue.message}`;
}
