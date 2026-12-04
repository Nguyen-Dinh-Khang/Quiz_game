/**
 * TÊN FILE: extended-types.test.ts
 * CÔNG DỤNG: Kiểm thử TDD cho 5 thể loại mở rộng (matching, ordering, dropdown_cloze, flashcard, numeric)
 *            và 5 thể loại sáng tạo mới (spot_the_error, bucket_sort, comparison_matrix, hotspot, parsons_blocks):
 *            validate Zod + chấm điểm + điểm từng phần + định dạng đáp án.
 * PHẠM VI DÙNG: Tầng Engine (validator.ts, grader.ts, registry.ts, question-types/*).
 */
import { describe, expect, it } from "vitest";
import { formatCorrectAnswer, formatUserAnswer, gradeQuestion, isAnswerProvided } from "./grader";
import { getQuestionType } from "./registry";
import { validateDeckJson } from "./validator";
import type {
  BucketSortQuestion,
  ComparisonMatrixQuestion,
  DropdownClozeQuestion,
  FlashcardQuestion,
  HotspotQuestion,
  MatchingQuestion,
  NumericQuestion,
  OrderingQuestion,
  ParsonsBlocksQuestion,
  SpotTheErrorQuestion,
} from "@/types/question";

const matchingQ: MatchingQuestion = {
  id: "m1",
  type: "matching",
  prompt: "Nối giao thức với cổng mặc định",
  pairs: [
    { id: "p1", left: "HTTP", right: "80" },
    { id: "p2", left: "HTTPS", right: "443" },
    { id: "p3", left: "SSH", right: "22" },
  ],
};

const orderingQ: OrderingQuestion = {
  id: "o1",
  type: "ordering",
  prompt: "Sắp xếp các bước bắt tay 3 bước TCP",
  items: ["SYN", "SYN-ACK", "ACK"],
};

const dropdownQ: DropdownClozeQuestion = {
  id: "d1",
  type: "dropdown_cloze",
  prompt: "React dùng {{1}} để cập nhật giao diện và {{2}} để quản lý trạng thái.",
  blanks: [
    { index: 1, options: ["Virtual DOM", "SQL", "FTP"], answer: "Virtual DOM" },
    { index: 2, options: ["useState", "useSQL"], answer: "useState" },
  ],
};

const flashcardQ: FlashcardQuestion = {
  id: "fc1",
  type: "flashcard",
  prompt: "Độ phức tạp tìm kiếm nhị phân (Binary Search)?",
  back: "O(log n)",
};

const numericQ: NumericQuestion = {
  id: "n1",
  type: "numeric",
  prompt: "Giá trị xấp xỉ của số Pi?",
  answer: 3.14,
  tolerance: 0.01,
  unit: "rad",
};

const spotErrorQ: SpotTheErrorQuestion = {
  id: "se1",
  type: "spot_the_error",
  prompt: "Chọn dòng bị lỗi off-by-one",
  layout: "lines",
  segments: [
    { id: "s1", text: "let sum = 0;" },
    { id: "s2", text: "for (let i = 0; i <= arr.length; i++)" },
    { id: "s3", text: "sum += arr[i];" },
  ],
  errorIds: ["s2"],
  correction: "Đổi <= thành <",
};

const bucketSortQ: BucketSortQuestion = {
  id: "bs1",
  type: "bucket_sort",
  prompt: "Phân loại đặc điểm TCP và UDP",
  buckets: [
    { id: "tcp", label: "TCP" },
    { id: "udp", label: "UDP" },
  ],
  items: [
    { id: "i1", text: "3-way handshake", bucketId: "tcp" },
    { id: "i2", text: "Đảm bảo thứ tự", bucketId: "tcp" },
    { id: "i3", text: "Header 8 byte", bucketId: "udp" },
    { id: "i4", text: "Không kết nối", bucketId: "udp" },
  ],
};

const matrixQ: ComparisonMatrixQuestion = {
  id: "cm1",
  type: "comparison_matrix",
  prompt: "So sánh var và let",
  rows: [
    { id: "var", label: "var" },
    { id: "let", label: "let" },
  ],
  columns: [
    { id: "block", label: "Block-scoped" },
    { id: "reassign", label: "Gán lại được" },
  ],
  correctCells: ["var::reassign", "let::block", "let::reassign"],
};

const hotspotQ: HotspotQuestion = {
  id: "hs1",
  type: "hotspot",
  prompt: "Chạm vào Load Balancer",
  imageUrl: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'></svg>",
  targets: [{ id: "t1", label: "Load Balancer", x: 50, y: 50, radius: 10 }],
};

const parsonsQ: ParsonsBlocksQuestion = {
  id: "pb1",
  type: "parsons_blocks",
  prompt: "Ghép 2 bước đồng bộ chuẩn",
  solution: ["Ghi IndexedDB", "Gọi /api/sync"],
  distractors: ["Xóa hết DB", "Lưu secret ở client"],
};

describe("validateDeckJson — 10 thể loại mở rộng & sáng tạo (không còn short_answer)", () => {
  it("chấp nhận bộ đề chứa đủ 5 mở rộng + 5 sáng tạo mới", () => {
    const res = validateDeckJson({
      schemaVersion: "1.0",
      meta: { title: "Bộ đề 10 loại nâng cao" },
      questions: [
        matchingQ,
        orderingQ,
        dropdownQ,
        flashcardQ,
        numericQ,
        spotErrorQ,
        bucketSortQ,
        matrixQ,
        hotspotQ,
        parsonsQ,
      ],
    });
    expect(res.ok).toBe(true);
  });

  it("từ chối short_answer sau khi đã xóa khỏi hệ thống", () => {
    expect(getQuestionType("short_answer")).toBeUndefined();
    const res = validateDeckJson({
      schemaVersion: "1.0",
      meta: { title: "Test" },
      questions: [{ id: "old", type: "short_answer", prompt: "Test", sampleAnswer: "x", gradingMode: "self_grade" }],
    });
    expect(res.ok).toBe(false);
  });

  it("báo lỗi khi dropdown_cloze có answer không nằm trong options hoặc thiếu {{1}}", () => {
    const bad = {
      ...dropdownQ,
      prompt: "Không có placeholder",
      blanks: [{ index: 1, options: ["A", "B"], answer: "C" }],
    };
    const res = validateDeckJson({ schemaVersion: "1.0", meta: { title: "Test" }, questions: [bad] });
    expect(res.ok).toBe(false);
  });

  it("báo lỗi khi numeric có tolerance âm", () => {
    const res = validateDeckJson({
      schemaVersion: "1.0",
      meta: { title: "Test" },
      questions: [{ ...numericQ, tolerance: -0.5 }],
    });
    expect(res.ok).toBe(false);
  });

  it("báo lỗi khi các thể loại sáng tạo có tham chiếu chéo sai", () => {
    const badSpot = validateDeckJson({
      schemaVersion: "1.0",
      meta: { title: "Test" },
      questions: [{ ...spotErrorQ, errorIds: ["missing"] }],
    });
    expect(badSpot.ok).toBe(false);

    const badBucket = validateDeckJson({
      schemaVersion: "1.0",
      meta: { title: "Test" },
      questions: [{ ...bucketSortQ, items: [{ id: "i1", text: "A", bucketId: "ghost" }, bucketSortQ.items[1]] }],
    });
    expect(badBucket.ok).toBe(false);

    const badMatrix = validateDeckJson({
      schemaVersion: "1.0",
      meta: { title: "Test" },
      questions: [{ ...matrixQ, correctCells: ["var::missing"] }],
    });
    expect(badMatrix.ok).toBe(false);

    const badHotspot = validateDeckJson({
      schemaVersion: "1.0",
      meta: { title: "Test" },
      questions: [{ ...hotspotQ, targets: [{ id: "t1", label: "LB", x: 120, y: 50, radius: 10 }] }],
    });
    expect(badHotspot.ok).toBe(false);
  });
});

describe("gradeQuestion — matching", () => {
  it("đúng 100% khi nối đúng mọi cặp", () => {
    expect(gradeQuestion(matchingQ, { p1: "80", p2: "443", p3: "22" })).toMatchObject({ isCorrect: true, score: 1 });
  });
  it("tính điểm từng phần theo số cặp đúng", () => {
    const r = gradeQuestion(matchingQ, { p1: "80", p2: "22", p3: "443" });
    expect(r.isCorrect).toBe(false);
    expect(r.score).toBeCloseTo(1 / 3);
  });
});

describe("gradeQuestion — ordering", () => {
  it("đúng khi thứ tự trùng khớp hoàn toàn", () => {
    expect(gradeQuestion(orderingQ, ["SYN", "SYN-ACK", "ACK"])).toMatchObject({ isCorrect: true, score: 1 });
  });
  it("tính điểm từng phần theo số vị trí khớp", () => {
    const r = gradeQuestion(orderingQ, ["SYN", "ACK", "SYN-ACK"]);
    expect(r.isCorrect).toBe(false);
    expect(r.score).toBeCloseTo(1 / 3);
  });
});

describe("gradeQuestion — dropdown_cloze", () => {
  it("đúng khi chọn đúng mọi ô dropdown", () => {
    expect(gradeQuestion(dropdownQ, { "1": "Virtual DOM", "2": "useState" })).toMatchObject({
      isCorrect: true,
      score: 1,
    });
  });
  it("tính điểm từng phần khi đúng 1/2 ô", () => {
    expect(gradeQuestion(dropdownQ, { "1": "Virtual DOM", "2": "useSQL" })).toMatchObject({
      isCorrect: false,
      score: 0.5,
    });
  });
});

describe("gradeQuestion — flashcard", () => {
  it("good và easy tính là đúng (1 điểm), hard 0.5 điểm, forgot 0 điểm", () => {
    expect(gradeQuestion(flashcardQ, "easy")).toMatchObject({ isCorrect: true, score: 1 });
    expect(gradeQuestion(flashcardQ, "good")).toMatchObject({ isCorrect: true, score: 1 });
    expect(gradeQuestion(flashcardQ, "hard")).toMatchObject({ isCorrect: false, score: 0.5 });
    expect(gradeQuestion(flashcardQ, "forgot")).toMatchObject({ isCorrect: false, score: 0 });
  });
});

describe("gradeQuestion — numeric (biên độ tolerance)", () => {
  it("chấp nhận giá trị nằm đúng trong biên độ tolerance", () => {
    expect(gradeQuestion(numericQ, 3.14)).toMatchObject({ isCorrect: true, score: 1 });
    expect(gradeQuestion(numericQ, 3.15)).toMatchObject({ isCorrect: true, score: 1 });
    expect(gradeQuestion(numericQ, 3.13)).toMatchObject({ isCorrect: true, score: 1 });
  });
  it("từ chối giá trị vượt ngoài biên độ tolerance", () => {
    expect(gradeQuestion(numericQ, 3.16)).toMatchObject({ isCorrect: false, score: 0 });
    expect(gradeQuestion(numericQ, 3.12)).toMatchObject({ isCorrect: false, score: 0 });
  });
  it("hỗ trợ tolerance mặc định = 0 (khớp chính xác)", () => {
    const exactQ: NumericQuestion = { id: "n2", type: "numeric", prompt: "2*5=?", answer: 10 };
    expect(gradeQuestion(exactQ, 10).isCorrect).toBe(true);
    expect(gradeQuestion(exactQ, 10.001).isCorrect).toBe(false);
  });
  it("định dạng đáp án có đơn vị và sai số", () => {
    expect(isAnswerProvided(numericQ, 0)).toBe(true);
    expect(formatUserAnswer(numericQ, 3.14)).toBe("3.14 rad");
    expect(formatCorrectAnswer(numericQ)).toBe("3.14 ± 0.01 rad");
  });
});

describe("gradeQuestion — spot_the_error", () => {
  it("đúng 100% khi chọn đúng mọi đoạn lỗi", () => {
    expect(gradeQuestion(spotErrorQ, ["s2"])).toMatchObject({ isCorrect: true, score: 1 });
  });
  it("trừ điểm khi chọn nhầm đoạn không lỗi", () => {
    expect(gradeQuestion(spotErrorQ, ["s1", "s2"])).toMatchObject({ isCorrect: false, score: 0 });
    expect(gradeQuestion(spotErrorQ, ["s1"])).toMatchObject({ isCorrect: false, score: 0 });
  });
});

describe("gradeQuestion — bucket_sort", () => {
  it("đúng 100% khi phân loại đúng tất cả thẻ", () => {
    expect(gradeQuestion(bucketSortQ, { i1: "tcp", i2: "tcp", i3: "udp", i4: "udp" })).toMatchObject({
      isCorrect: true,
      score: 1,
    });
  });
  it("tính điểm từng phần theo số thẻ đúng giỏ", () => {
    expect(gradeQuestion(bucketSortQ, { i1: "tcp", i2: "udp", i3: "udp", i4: "tcp" })).toMatchObject({
      isCorrect: false,
      score: 0.5,
    });
  });
});

describe("gradeQuestion — comparison_matrix", () => {
  it("đúng 100% khi tick chính xác tập ô đúng", () => {
    expect(gradeQuestion(matrixQ, ["var::reassign", "let::block", "let::reassign"])).toMatchObject({
      isCorrect: true,
      score: 1,
    });
  });
  it("tính điểm từng phần và trừ ô tick thừa", () => {
    const partial = gradeQuestion(matrixQ, ["var::reassign", "let::block"]);
    expect(partial.isCorrect).toBe(false);
    expect(partial.score).toBeCloseTo(2 / 3);

    const withWrong = gradeQuestion(matrixQ, ["var::block", "var::reassign", "let::block"]);
    expect(withWrong.isCorrect).toBe(false);
    expect(withWrong.score).toBeCloseTo(1 / 3);
  });
});

describe("gradeQuestion — hotspot", () => {
  it("chấp nhận tọa độ nằm trong bán kính vùng đích", () => {
    expect(gradeQuestion(hotspotQ, { x: "50", y: "50" })).toMatchObject({ isCorrect: true, score: 1 });
    expect(gradeQuestion(hotspotQ, { x: "56", y: "58" })).toMatchObject({ isCorrect: true, score: 1 });
    expect(formatUserAnswer(hotspotQ, { x: "50", y: "50" })).toContain("Load Balancer");
  });
  it("từ chối tọa độ nằm ngoài bán kính", () => {
    expect(gradeQuestion(hotspotQ, { x: "58", y: "58" })).toMatchObject({ isCorrect: false, score: 0 });
    expect(formatUserAnswer(hotspotQ, { x: "10", y: "10" })).toContain("Ngoài vùng đích");
  });
});

describe("gradeQuestion — parsons_blocks", () => {
  it("đúng 100% khi ghép đủ khối chuẩn theo đúng thứ tự", () => {
    expect(gradeQuestion(parsonsQ, ["Ghi IndexedDB", "Gọi /api/sync"])).toMatchObject({
      isCorrect: true,
      score: 1,
    });
  });
  it("chấm từng phần và trừ điểm nếu chèn thừa mảnh nhiễu", () => {
    expect(gradeQuestion(parsonsQ, ["Ghi IndexedDB", "Xóa hết DB"])).toMatchObject({
      isCorrect: false,
      score: 0.5,
    });
    expect(gradeQuestion(parsonsQ, ["Ghi IndexedDB", "Gọi /api/sync", "Xóa hết DB"])).toMatchObject({
      isCorrect: false,
      score: 0.5,
    });
  });
});
