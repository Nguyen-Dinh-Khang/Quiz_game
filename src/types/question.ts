/**
 * TÊN FILE: question.ts
 * CÔNG DỤNG: Định nghĩa Zod schema + TypeScript type cho đầy đủ 14 thể loại câu hỏi thực chiến chuẩn v1.0
 *            (4 cốt lõi + 5 mở rộng + 5 sáng tạo mới), kiểu đáp án người dùng (AnswerValue) và kết quả chấm điểm (GradeResult).
 * PHẠM VI DÙNG: Tầng Engine (registry, validator, grader), Storage và 14 Renderer plugins.
 */
import { z } from "zod";

export const SCHEMA_VERSION = "1.0";

/** 4 thể loại câu hỏi cốt lõi (Giai đoạn 1). */
export const CORE_QUESTION_TYPES = [
  "single_choice",
  "multi_choice",
  "true_false",
  "fill_blank",
] as const;

/** 5 thể loại câu hỏi mở rộng thực chiến. */
export const EXTENDED_QUESTION_TYPES = [
  "matching",
  "ordering",
  "dropdown_cloze",
  "flashcard",
  "numeric",
] as const;

/** 5 thể loại câu hỏi sáng tạo mới (tương tác trực quan & chấm tự động). */
export const CREATIVE_QUESTION_TYPES = [
  "spot_the_error",
  "bucket_sort",
  "comparison_matrix",
  "hotspot",
  "parsons_blocks",
] as const;

/** Đầy đủ 14 thể loại câu hỏi chuẩn v1.0. */
export const ALL_QUESTION_TYPES = [
  ...CORE_QUESTION_TYPES,
  ...EXTENDED_QUESTION_TYPES,
  ...CREATIVE_QUESTION_TYPES,
] as const;

export type CoreQuestionType = (typeof CORE_QUESTION_TYPES)[number];
export type ExtendedQuestionType = (typeof EXTENDED_QUESTION_TYPES)[number];
export type CreativeQuestionType = (typeof CREATIVE_QUESTION_TYPES)[number];
export type QuestionTypeCode = (typeof ALL_QUESTION_TYPES)[number];

const nonEmptyText = (field: string) =>
  z.string({ error: `"${field}" phải là chuỗi ký tự` }).trim().min(1, { error: `"${field}" không được để trống` });

export const difficultySchema = z.enum(["easy", "medium", "hard"], {
  error: '"difficulty" chỉ nhận "easy" | "medium" | "hard"',
});

export const mediaSchema = z
  .object({
    imageUrl: z.string().optional(),
    audioUrl: z.string().optional(),
  })
  .optional();

/** Các trường chung mà mọi thể loại câu hỏi đều kế thừa. */
export const baseQuestionShape = {
  id: nonEmptyText("id"),
  prompt: nonEmptyText("prompt"),
  difficulty: difficultySchema.optional(),
  tags: z.array(z.string(), { error: '"tags" phải là mảng chuỗi' }).optional(),
  media: mediaSchema,
  hint: z.string().optional(),
  explanation: z.string().optional(),
};

export const choiceOptionSchema = z.object({
  id: nonEmptyText("options[].id"),
  text: nonEmptyText("options[].text"),
});

const optionsSchema = z
  .array(choiceOptionSchema, { error: '"options" phải là mảng { id, text }' })
  .min(2, { error: '"options" cần ít nhất 2 đáp án' });

/** Kiểm tra các option id không bị trùng nhau. */
function hasUniqueIds(items: { id: string }[]): boolean {
  return new Set(items.map((o) => o.id)).size === items.length;
}

// --- 4 THỂ LOẠI CỐT LÕI ---

export const singleChoiceSchema = z
  .object({
    ...baseQuestionShape,
    type: z.literal("single_choice"),
    options: optionsSchema,
    answer: nonEmptyText("answer"),
  })
  .superRefine((q, ctx) => {
    if (!hasUniqueIds(q.options)) {
      ctx.addIssue({ code: "custom", path: ["options"], message: "Các option id bị trùng nhau" });
    }
    if (!q.options.some((o) => o.id === q.answer)) {
      ctx.addIssue({ code: "custom", path: ["answer"], message: `"answer" = "${q.answer}" không khớp với option id nào` });
    }
  });

export const multiChoiceSchema = z
  .object({
    ...baseQuestionShape,
    type: z.literal("multi_choice"),
    options: optionsSchema,
    answer: z
      .array(z.string(), { error: '"answer" phải là mảng option id' })
      .min(1, { error: '"answer" cần ít nhất 1 đáp án đúng' }),
    partialCredit: z.boolean().optional(),
  })
  .superRefine((q, ctx) => {
    if (!hasUniqueIds(q.options)) {
      ctx.addIssue({ code: "custom", path: ["options"], message: "Các option id bị trùng nhau" });
    }
    const ids = new Set(q.options.map((o) => o.id));
    const unknown = q.answer.filter((a) => !ids.has(a));
    if (unknown.length > 0) {
      ctx.addIssue({ code: "custom", path: ["answer"], message: `"answer" chứa id không tồn tại: ${unknown.join(", ")}` });
    }
  });

export const trueFalseSchema = z.object({
  ...baseQuestionShape,
  type: z.literal("true_false"),
  answer: z.boolean({ error: '"answer" phải là true hoặc false' }),
});

export const fillBlankItemSchema = z.object({
  index: z.number({ error: '"blanks[].index" phải là số' }).int().positive({ error: '"blanks[].index" phải là số nguyên dương' }),
  accepted: z
    .array(z.string(), { error: '"blanks[].accepted" phải là mảng chuỗi' })
    .min(1, { error: '"blanks[].accepted" cần ít nhất 1 đáp án chấp nhận' }),
  caseSensitive: z.boolean().optional(),
});

export const fillBlankSchema = z
  .object({
    ...baseQuestionShape,
    type: z.literal("fill_blank"),
    blanks: z
      .array(fillBlankItemSchema, { error: '"blanks" phải là mảng' })
      .min(1, { error: '"blanks" cần ít nhất 1 ô trống' }),
  })
  .superRefine((q, ctx) => {
    q.blanks.forEach((blank, i) => {
      if (!q.prompt.includes(`{{${blank.index}}}`)) {
        ctx.addIssue({
          code: "custom",
          path: ["blanks", i, "index"],
          message: `"prompt" không chứa ký hiệu ô trống {{${blank.index}}}`,
        });
      }
    });
  });

// --- 6 THỂ LOẠI MỞ RỘNG (GIAI ĐOẠN 2) ---

export const matchingPairSchema = z.object({
  id: nonEmptyText("pairs[].id"),
  left: nonEmptyText("pairs[].left"),
  right: nonEmptyText("pairs[].right"),
});

export const matchingSchema = z
  .object({
    ...baseQuestionShape,
    type: z.literal("matching"),
    pairs: z
      .array(matchingPairSchema, { error: '"pairs" phải là mảng { id, left, right }' })
      .min(2, { error: '"pairs" cần ít nhất 2 cặp nối' }),
  })
  .superRefine((q, ctx) => {
    if (!hasUniqueIds(q.pairs)) {
      ctx.addIssue({ code: "custom", path: ["pairs"], message: "Các pair id bị trùng nhau" });
    }
  });

export const orderingSchema = z.object({
  ...baseQuestionShape,
  type: z.literal("ordering"),
  items: z
    .array(nonEmptyText("items[]"), { error: '"items" phải là mảng chuỗi theo thứ tự đúng' })
    .min(2, { error: '"items" cần ít nhất 2 mục để sắp xếp' }),
});

export const dropdownBlankSchema = z
  .object({
    index: z.number({ error: '"blanks[].index" phải là số' }).int().positive({ error: '"blanks[].index" phải là số nguyên dương' }),
    options: z
      .array(nonEmptyText("blanks[].options[]"), { error: '"blanks[].options" phải là mảng chuỗi' })
      .min(2, { error: '"blanks[].options" cần ít nhất 2 lựa chọn' }),
    answer: nonEmptyText("blanks[].answer"),
  })
  .superRefine((b, ctx) => {
    if (!b.options.includes(b.answer)) {
      ctx.addIssue({
        code: "custom",
        path: ["answer"],
        message: `"answer" = "${b.answer}" không nằm trong danh sách options`,
      });
    }
  });

export const dropdownClozeSchema = z
  .object({
    ...baseQuestionShape,
    type: z.literal("dropdown_cloze"),
    blanks: z
      .array(dropdownBlankSchema, { error: '"blanks" phải là mảng' })
      .min(1, { error: '"blanks" cần ít nhất 1 ô dropdown' }),
  })
  .superRefine((q, ctx) => {
    q.blanks.forEach((blank, i) => {
      if (!q.prompt.includes(`{{${blank.index}}}`)) {
        ctx.addIssue({
          code: "custom",
          path: ["blanks", i, "index"],
          message: `"prompt" không chứa ký hiệu ô trống {{${blank.index}}}`,
        });
      }
    });
  });

export const flashcardSchema = z.object({
  ...baseQuestionShape,
  type: z.literal("flashcard"),
  back: nonEmptyText("back"),
});

export const numericSchema = z.object({
  ...baseQuestionShape,
  type: z.literal("numeric"),
  answer: z.number({ error: '"answer" phải là số' }).finite({ error: '"answer" phải là số hữu hạn' }),
  tolerance: z
    .number({ error: '"tolerance" phải là số' })
    .min(0, { error: '"tolerance" không được âm' })
    .optional(),
  unit: z.string().optional(),
});

// --- 5 THỂ LOẠI SÁNG TẠO MỚI ---

export const spotErrorSegmentSchema = z.object({
  id: nonEmptyText("segments[].id"),
  text: nonEmptyText("segments[].text"),
});

export const spotTheErrorSchema = z
  .object({
    ...baseQuestionShape,
    type: z.literal("spot_the_error"),
    segments: z
      .array(spotErrorSegmentSchema, { error: '"segments" phải là mảng { id, text }' })
      .min(2, { error: '"segments" cần ít nhất 2 đoạn hoặc dòng' }),
    layout: z.enum(["lines", "inline"]).optional(),
    errorIds: z
      .array(z.string(), { error: '"errorIds" phải là mảng segment id' })
      .min(1, { error: '"errorIds" cần ít nhất 1 đoạn lỗi' }),
    correction: z.string().optional(),
  })
  .superRefine((q, ctx) => {
    if (!hasUniqueIds(q.segments)) {
      ctx.addIssue({ code: "custom", path: ["segments"], message: "Các segment id bị trùng nhau" });
    }
    const segIds = new Set(q.segments.map((s) => s.id));
    const unknown = q.errorIds.filter((eid) => !segIds.has(eid));
    if (unknown.length > 0) {
      ctx.addIssue({
        code: "custom",
        path: ["errorIds"],
        message: `"errorIds" chứa id không tồn tại: ${unknown.join(", ")}`,
      });
    }
  });

export const bucketDefinitionSchema = z.object({
  id: nonEmptyText("buckets[].id"),
  label: nonEmptyText("buckets[].label"),
});

export const bucketItemSchema = z.object({
  id: nonEmptyText("items[].id"),
  text: nonEmptyText("items[].text"),
  bucketId: nonEmptyText("items[].bucketId"),
});

export const bucketSortSchema = z
  .object({
    ...baseQuestionShape,
    type: z.literal("bucket_sort"),
    buckets: z
      .array(bucketDefinitionSchema, { error: '"buckets" phải là mảng { id, label }' })
      .min(2, { error: '"buckets" cần ít nhất 2 nhóm phân loại' }),
    items: z
      .array(bucketItemSchema, { error: '"items" phải là mảng { id, text, bucketId }' })
      .min(2, { error: '"items" cần ít nhất 2 thẻ cần phân loại' }),
  })
  .superRefine((q, ctx) => {
    if (!hasUniqueIds(q.buckets)) {
      ctx.addIssue({ code: "custom", path: ["buckets"], message: "Các bucket id bị trùng nhau" });
    }
    if (!hasUniqueIds(q.items)) {
      ctx.addIssue({ code: "custom", path: ["items"], message: "Các item id bị trùng nhau" });
    }
    const bucketIds = new Set(q.buckets.map((b) => b.id));
    q.items.forEach((item, i) => {
      if (!bucketIds.has(item.bucketId)) {
        ctx.addIssue({
          code: "custom",
          path: ["items", i, "bucketId"],
          message: `bucketId "${item.bucketId}" không tồn tại trong danh sách buckets`,
        });
      }
    });
  });

export const matrixAxisSchema = z.object({
  id: nonEmptyText("id"),
  label: nonEmptyText("label"),
});

export const comparisonMatrixSchema = z
  .object({
    ...baseQuestionShape,
    type: z.literal("comparison_matrix"),
    rows: z
      .array(matrixAxisSchema, { error: '"rows" phải là mảng { id, label }' })
      .min(2, { error: '"rows" cần ít nhất 2 hàng' }),
    columns: z
      .array(matrixAxisSchema, { error: '"columns" phải là mảng { id, label }' })
      .min(2, { error: '"columns" cần ít nhất 2 cột' }),
    correctCells: z
      .array(z.string(), { error: '"correctCells" phải là mảng chuỗi dạng "rowId::colId"' })
      .min(1, { error: '"correctCells" cần ít nhất 1 ô đúng' }),
  })
  .superRefine((q, ctx) => {
    if (!hasUniqueIds(q.rows)) {
      ctx.addIssue({ code: "custom", path: ["rows"], message: "Các row id bị trùng nhau" });
    }
    if (!hasUniqueIds(q.columns)) {
      ctx.addIssue({ code: "custom", path: ["columns"], message: "Các column id bị trùng nhau" });
    }
    const rowIds = new Set(q.rows.map((r) => r.id));
    const colIds = new Set(q.columns.map((c) => c.id));
    q.correctCells.forEach((cell, i) => {
      const parts = cell.split("::");
      if (parts.length !== 2 || !rowIds.has(parts[0]) || !colIds.has(parts[1])) {
        ctx.addIssue({
          code: "custom",
          path: ["correctCells", i],
          message: `Ô "${cell}" không khớp dạng "rowId::colId" hợp lệ`,
        });
      }
    });
  });

export const hotspotTargetSchema = z.object({
  id: nonEmptyText("targets[].id"),
  label: nonEmptyText("targets[].label"),
  x: z.number({ error: '"targets[].x" phải là số' }).min(0).max(100),
  y: z.number({ error: '"targets[].y" phải là số' }).min(0).max(100),
  radius: z.number({ error: '"targets[].radius" phải là số' }).min(1).max(50),
});

export const hotspotSchema = z
  .object({
    ...baseQuestionShape,
    type: z.literal("hotspot"),
    imageUrl: nonEmptyText("imageUrl"),
    imageAlt: z.string().optional(),
    targets: z
      .array(hotspotTargetSchema, { error: '"targets" phải là mảng vùng đích' })
      .min(1, { error: '"targets" cần ít nhất 1 vùng đích' }),
  })
  .superRefine((q, ctx) => {
    if (!hasUniqueIds(q.targets)) {
      ctx.addIssue({ code: "custom", path: ["targets"], message: "Các target id bị trùng nhau" });
    }
  });

export const parsonsBlocksSchema = z.object({
  ...baseQuestionShape,
  type: z.literal("parsons_blocks"),
  solution: z
    .array(nonEmptyText("solution[]"), { error: '"solution" phải là mảng chuỗi các khối đúng thứ tự' })
    .min(2, { error: '"solution" cần ít nhất 2 khối' }),
  distractors: z
    .array(nonEmptyText("distractors[]"), { error: '"distractors" phải là mảng mảnh nhiễu' })
    .min(1, { error: '"distractors" cần ít nhất 1 mảnh nhiễu' }),
});

export type ChoiceOption = z.infer<typeof choiceOptionSchema>;
export type SingleChoiceQuestion = z.infer<typeof singleChoiceSchema>;
export type MultiChoiceQuestion = z.infer<typeof multiChoiceSchema>;
export type TrueFalseQuestion = z.infer<typeof trueFalseSchema>;
export type FillBlankQuestion = z.infer<typeof fillBlankSchema>;
export type MatchingQuestion = z.infer<typeof matchingSchema>;
export type OrderingQuestion = z.infer<typeof orderingSchema>;
export type DropdownClozeQuestion = z.infer<typeof dropdownClozeSchema>;
export type FlashcardQuestion = z.infer<typeof flashcardSchema>;
export type NumericQuestion = z.infer<typeof numericSchema>;
export type SpotTheErrorQuestion = z.infer<typeof spotTheErrorSchema>;
export type BucketSortQuestion = z.infer<typeof bucketSortSchema>;
export type ComparisonMatrixQuestion = z.infer<typeof comparisonMatrixSchema>;
export type HotspotTarget = z.infer<typeof hotspotTargetSchema>;
export type HotspotQuestion = z.infer<typeof hotspotSchema>;
export type ParsonsBlocksQuestion = z.infer<typeof parsonsBlocksSchema>;

export const FLASHCARD_RATINGS = ["forgot", "hard", "good", "easy"] as const;
export type FlashcardRating = (typeof FLASHCARD_RATINGS)[number];

/** Union đầy đủ 14 thể loại câu hỏi thực chiến chuẩn v1.0. */
export type Question =
  | SingleChoiceQuestion
  | MultiChoiceQuestion
  | TrueFalseQuestion
  | FillBlankQuestion
  | MatchingQuestion
  | OrderingQuestion
  | DropdownClozeQuestion
  | FlashcardQuestion
  | NumericQuestion
  | SpotTheErrorQuestion
  | BucketSortQuestion
  | ComparisonMatrixQuestion
  | HotspotQuestion
  | ParsonsBlocksQuestion;

/** Các trường chung tối thiểu của một câu hỏi bất kỳ. */
export interface BaseQuestion {
  id: string;
  type: string;
  prompt: string;
  difficulty?: "easy" | "medium" | "hard";
  tags?: string[];
  media?: { imageUrl?: string; audioUrl?: string };
  hint?: string;
  explanation?: string;
}

/** Giá trị đáp án người dùng (JSON-serializable để lưu IndexedDB/MongoDB). */
export type AnswerValue = string | number | boolean | string[] | Record<string, string> | null;

/** Kết quả chấm điểm chuẩn hóa của mọi thể loại câu hỏi. */
export interface GradeResult {
  isCorrect: boolean;
  /** Điểm trong khoảng 0..1 */
  score: number;
  feedback?: string;
}
