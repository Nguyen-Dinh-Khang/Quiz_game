/**
 * TÊN FILE: page.tsx (Quiz Studio & AI Prompt Generator)
 * CÔNG DỤNG: Trang Quiz Studio (/builder) — soạn/sửa bộ đề trực quan kèm Live Preview bằng chính
 *            QuestionRenderer, lưu thẳng vào Thư viện hoặc xuất file .json, và công cụ sinh AI Prompt
 *            chuẩn schemaVersion "1.0" để nhờ AI tạo bộ đề từ tài liệu học.
 * PHẠM VI DÙNG: Route `/builder`.
 */
"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Download, PenTool, Plus, Save, Sparkles, Trash2 } from "lucide-react";
import { QuestionRenderer } from "@/components/questions/QuestionRenderer";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { getQuestionTypeLabel } from "@/engine/registry";
import { useDecks } from "@/hooks/useDecks";
import type { AnswerValue, Question } from "@/types/question";

type BuilderTab = "editor" | "ai_prompt";
type EditableType = "single_choice" | "true_false" | "flashcard" | "numeric";

function createTemplateQuestion(type: EditableType, index: number): Question {
  const id = `q${index}`;
  if (type === "true_false") {
    return {
      id,
      type: "true_false",
      prompt: "Nội dung nhận định Đúng/Sai...",
      answer: true,
      tags: ["Chung"],
      explanation: "",
    };
  }
  if (type === "flashcard") {
    return {
      id,
      type: "flashcard",
      prompt: "Mặt trước: Khái niệm hoặc câu hỏi...",
      back: "Mặt sau: Định nghĩa hoặc đáp án ngắn gọn...",
      tags: ["Chung"],
    };
  }
  if (type === "numeric") {
    return {
      id,
      type: "numeric",
      prompt: "Nhập kết quả số (hỗ trợ công thức $KaTeX$)...",
      answer: 42,
      tolerance: 0,
      unit: "",
      tags: ["Chung"],
    };
  }
  return {
    id,
    type: "single_choice",
    prompt: "Nội dung câu hỏi chọn 1 đáp án...",
    options: [
      { id: "a", text: "Đáp án A" },
      { id: "b", text: "Đáp án B" },
      { id: "c", text: "Đáp án C" },
      { id: "d", text: "Đáp án D" },
    ],
    answer: "a",
    tags: ["Chung"],
    explanation: "",
  };
}

function buildAiPrompt(topic: string, count: number, types: string[]): string {
  return `Hãy đóng vai chuyên gia giáo dục và tạo cho tôi một bộ đề ôn tập gồm ${count} câu hỏi về chủ đề: "${topic || "[Điền chủ đề hoặc dán tài liệu học của bạn vào đây]"}".

YÊU CẦU BẮT BUỘC:
1. Chỉ trả về duy nhất một khối JSON hợp lệ, KHÔNG kèm lời giải thích thừa bên ngoài.
2. Tuân thủ chính xác schemaVersion "1.0" dưới đây.
3. Sử dụng các thể loại câu hỏi sau: ${types.join(", ")}.
4. Hỗ trợ Markdown, công thức toán KaTeX ($...$) và có đủ "hint", "explanation", "tags" cho mỗi câu.

CẤU TRÚC JSON CHUẨN:
{
  "schemaVersion": "1.0",
  "meta": {
    "title": "Tên bộ đề ngắn gọn",
    "description": "Mô tả 1 câu",
    "subject": "Môn học",
    "tags": ["Tag1", "Tag2"],
    "defaultTimeLimitSec": 600,
    "shuffleQuestions": true
  },
  "questions": [
    {
      "id": "q1",
      "type": "single_choice",
      "difficulty": "medium",
      "tags": ["Tag1"],
      "prompt": "Câu hỏi...",
      "options": [
        { "id": "a", "text": "Đáp án A" },
        { "id": "b", "text": "Đáp án B" }
      ],
      "answer": "a",
      "hint": "Gợi ý ngắn",
      "explanation": "Giải thích chi tiết"
    }
  ]
}

LƯU Ý HỢP ĐỒNG CÁC DẠNG KHÁC:
- multi_choice: "options": [{id,text}], "answer": ["a","b"], "partialCredit": true
- true_false: "answer": true | false
- fill_blank: "prompt" chứa {{1}}, {{2}}; "blanks": [{"index": 1, "accepted": ["đáp án 1", "đáp án 2"]}]
- matching: "pairs": [{"id": "p1", "left": "A", "right": "B"}]
- ordering: "items": ["Bước 1", "Bước 2", "Bước 3"]
- dropdown_cloze: "prompt" chứa {{1}}; "blanks": [{"index": 1, "options": ["A","B"], "answer": "A"}]
- flashcard: "back": "Nội dung mặt sau"
- numeric: "answer": 3.14, "tolerance": 0.01, "unit": "cm"
- spot_the_error: "segments": [{"id":"s1","text":"..."}], "layout": "lines", "errorIds": ["s1"], "correction": "..."
- bucket_sort: "buckets": [{"id":"b1","label":"Nhóm A"}], "items": [{"id":"i1","text":"Thẻ 1","bucketId":"b1"}]
- comparison_matrix: "rows": [{"id":"r1","label":"..."}], "columns": [{"id":"c1","label":"..."}], "correctCells": ["r1::c1"]
- hotspot: "imageUrl": "...", "targets": [{"id":"t1","label":"...","x":50,"y":50,"radius":12}]
- parsons_blocks: "solution": ["Bước đúng 1", "Bước đúng 2"], "distractors": ["Mảnh nhiễu sai"]`;
}

export default function BuilderPage() {
  const router = useRouter();
  const { importFromJson } = useDecks();

  const [tab, setTab] = useState<BuilderTab>("editor");
  const [title, setTitle] = useState("Bộ đề tự soạn mới");
  const [subject, setSubject] = useState("Tổng hợp");
  const [description, setDescription] = useState("");
  const [questions, setQuestions] = useState<Question[]>(() => [createTemplateQuestion("single_choice", 1)]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [previewAnswer, setPreviewAnswer] = useState<AnswerValue>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // State cho AI Prompt Generator
  const [aiTopic, setAiTopic] = useState("");
  const [aiCount, setAiCount] = useState(10);
  const [copied, setCopied] = useState(false);

  const safeIdx = Math.min(selectedIdx, Math.max(0, questions.length - 1));
  const current = questions[safeIdx] ?? null;

  const deckJsonPayload = useMemo(
    () => ({
      schemaVersion: "1.0" as const,
      meta: {
        title: title.trim() || "Bộ đề chưa đặt tên",
        subject: subject.trim() || "Tổng hợp",
        description: description.trim(),
        tags: [...new Set(questions.flatMap((q) => q.tags ?? []))],
        defaultTimeLimitSec: questions.length * 60,
        shuffleQuestions: true,
      },
      questions,
    }),
    [title, subject, description, questions],
  );

  function updateCurrent(updater: (q: Question) => Question) {
    setQuestions((prev) => prev.map((q, i) => (i === safeIdx ? updater(q) : q)));
  }

  function addQuestion(type: EditableType) {
    const next = createTemplateQuestion(type, questions.length + 1);
    setQuestions((prev) => [...prev, next]);
    setSelectedIdx(questions.length);
    setPreviewAnswer(null);
  }

  function removeQuestion(index: number) {
    if (questions.length <= 1) return;
    setQuestions((prev) => prev.filter((_, i) => i !== index));
    setSelectedIdx(Math.max(0, index - 1));
  }

  async function handleSaveToLibrary() {
    setSaveError(null);
    setSaveMessage(null);
    const result = await importFromJson(deckJsonPayload);
    if (!result.ok) {
      setSaveError(result.issues[0]?.message ?? "Dữ liệu bộ đề chưa hợp lệ.");
      return;
    }
    setSaveMessage("Đã lưu bộ đề vào Thư viện thành công!");
    window.setTimeout(() => router.push("/library"), 900);
  }

  function handleDownloadJson() {
    const blob = new Blob([JSON.stringify(deckJsonPayload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${(title.trim() || "quiz-deck").toLowerCase().replace(/\s+/g, "-")}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const aiPromptText = useMemo(
    () =>
      buildAiPrompt(aiTopic, aiCount, [
        "single_choice",
        "multi_choice",
        "true_false",
        "fill_blank",
        "matching",
        "ordering",
        "flashcard",
        "numeric",
      ]),
    [aiTopic, aiCount],
  );

  async function handleCopyPrompt() {
    await navigator.clipboard.writeText(aiPromptText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <PenTool className="h-6 w-6 text-primary" />
            <h1 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">
              Quiz Studio &amp; AI Prompt
            </h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Soạn câu hỏi trực quan kèm Live Preview hoặc tạo prompt chuẩn v1.0 để AI sinh đề từ tài liệu.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant={tab === "editor" ? "primary" : "secondary"} onClick={() => setTab("editor")}>
            <PenTool className="h-4 w-4" />
            Soạn đề trực quan
          </Button>
          <Button size="sm" variant={tab === "ai_prompt" ? "primary" : "secondary"} onClick={() => setTab("ai_prompt")}>
            <Sparkles className="h-4 w-4" />
            AI Prompt Generator
          </Button>
        </div>
      </div>

      {tab === "ai_prompt" ? (
        <Card className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_160px]">
            <label className="space-y-1 text-xs font-medium text-muted-foreground">
              <span>Chủ đề hoặc nội dung bài học</span>
              <input
                type="text"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="Ví dụ: Mạng máy tính chương TCP/IP, hoặc Lịch sử Việt Nam..."
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-foreground outline-none focus:border-primary"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-muted-foreground">
              <span>Số lượng câu hỏi</span>
              <input
                type="number"
                min={3}
                max={50}
                value={aiCount}
                onChange={(e) => setAiCount(Math.max(3, Math.min(50, Number(e.target.value) || 10)))}
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 py-2 font-mono text-sm text-foreground outline-none focus:border-primary"
              />
            </label>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground">
              Prompt chuẩn <code className="font-mono text-primary">schemaVersion: &quot;1.0&quot;</code>
            </span>
            <Button variant="accent" size="sm" onClick={() => void handleCopyPrompt()}>
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Đã sao chép!" : "Copy AI Prompt"}
            </Button>
          </div>

          <textarea
            readOnly
            rows={14}
            value={aiPromptText}
            className="w-full rounded-xl border border-border bg-muted/40 p-3.5 font-mono text-xs text-foreground outline-none"
          />
        </Card>
      ) : (
        <div className="space-y-5">
          {/* Thông tin bộ đề */}
          <Card className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="space-y-1 text-xs font-medium text-muted-foreground sm:col-span-2">
              <span>Tên bộ đề</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-foreground outline-none focus:border-primary"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-muted-foreground">
              <span>Môn học</span>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-foreground outline-none focus:border-primary"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-muted-foreground sm:col-span-3">
              <span>Mô tả ngắn</span>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ghi chú ngắn về mục tiêu của bộ đề..."
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-foreground outline-none focus:border-primary"
              />
            </label>
          </Card>

          {/* Thanh danh sách câu & nút thêm */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {questions.map((q, idx) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setSelectedIdx(idx);
                    setPreviewAnswer(null);
                  }}
                  className={`min-h-10 cursor-pointer rounded-xl border px-3 py-1 font-mono text-xs font-semibold ${
                    idx === safeIdx
                      ? "border-primary bg-primary text-on-primary"
                      : "border-border bg-card text-foreground hover:bg-muted"
                  }`}
                >
                  #{idx + 1}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "single_choice", label: "Trắc nghiệm" },
                  { id: "true_false", label: "Đúng/Sai" },
                  { id: "flashcard", label: "Flashcard" },
                  { id: "numeric", label: "Nhập số" },
                ] as const
              ).map((item) => (
                <Button key={item.id} size="sm" variant="secondary" onClick={() => addQuestion(item.id)}>
                  <Plus className="h-3.5 w-3.5" />
                  {item.label}
                </Button>
              ))}
            </div>
          </div>

          {current && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {/* Cột trái: Form soạn */}
              <Card className="space-y-4">
                <div className="flex items-center justify-between">
                  <Badge tone="primary">{getQuestionTypeLabel(current.type)}</Badge>
                  <button
                    type="button"
                    disabled={questions.length <= 1}
                    aria-label="Xóa câu hỏi hiện tại"
                    onClick={() => removeQuestion(safeIdx)}
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <label className="block space-y-1 text-xs font-medium text-muted-foreground">
                  <span>Nội dung câu hỏi (hỗ trợ Markdown &amp; $KaTeX$)</span>
                  <textarea
                    rows={3}
                    value={current.prompt}
                    onChange={(e) => updateCurrent((q) => ({ ...q, prompt: e.target.value }))}
                    className="w-full rounded-xl border border-border bg-background p-3 text-sm text-foreground outline-none focus:border-primary"
                  />
                </label>

                {current.type === "single_choice" && (
                  <div className="space-y-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Các đáp án (chọn nút radio làm đáp án đúng)
                    </span>
                    {current.options.map((opt, oIdx) => (
                      <div key={opt.id} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="correct-option"
                          checked={current.answer === opt.id}
                          onChange={() => updateCurrent((q) => (q.type === "single_choice" ? { ...q, answer: opt.id } : q))}
                          className="h-4 w-4 accent-primary"
                        />
                        <input
                          type="text"
                          value={opt.text}
                          onChange={(e) =>
                            updateCurrent((q) => {
                              if (q.type !== "single_choice") return q;
                              const nextOpts = q.options.map((o, idx) =>
                                idx === oIdx ? { ...o, text: e.target.value } : o,
                              );
                              return { ...q, options: nextOpts };
                            })
                          }
                          className="min-h-10 flex-1 rounded-lg border border-border bg-background px-3 py-1.5 text-sm text-foreground outline-none focus:border-primary"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {current.type === "true_false" && (
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium text-muted-foreground">Đáp án đúng:</span>
                    <Button
                      size="sm"
                      variant={current.answer ? "primary" : "secondary"}
                      onClick={() => updateCurrent((q) => (q.type === "true_false" ? { ...q, answer: true } : q))}
                    >
                      Đúng
                    </Button>
                    <Button
                      size="sm"
                      variant={!current.answer ? "primary" : "secondary"}
                      onClick={() => updateCurrent((q) => (q.type === "true_false" ? { ...q, answer: false } : q))}
                    >
                      Sai
                    </Button>
                  </div>
                )}

                {current.type === "flashcard" && (
                  <label className="block space-y-1 text-xs font-medium text-muted-foreground">
                    <span>Mặt sau (Đáp án)</span>
                    <textarea
                      rows={3}
                      value={current.back}
                      onChange={(e) => updateCurrent((q) => (q.type === "flashcard" ? { ...q, back: e.target.value } : q))}
                      className="w-full rounded-xl border border-border bg-background p-3 text-sm text-foreground outline-none focus:border-primary"
                    />
                  </label>
                )}

                {current.type === "numeric" && (
                  <div className="grid grid-cols-3 gap-2">
                    <label className="space-y-1 text-xs font-medium text-muted-foreground">
                      <span>Đáp án số</span>
                      <input
                        type="number"
                        step="any"
                        value={current.answer}
                        onChange={(e) =>
                          updateCurrent((q) =>
                            q.type === "numeric" ? { ...q, answer: Number(e.target.value) || 0 } : q,
                          )
                        }
                        className="min-h-10 w-full rounded-lg border border-border bg-background px-2.5 py-1.5 font-mono text-sm"
                      />
                    </label>
                    <label className="space-y-1 text-xs font-medium text-muted-foreground">
                      <span>Sai số (±)</span>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={current.tolerance ?? 0}
                        onChange={(e) =>
                          updateCurrent((q) =>
                            q.type === "numeric" ? { ...q, tolerance: Math.max(0, Number(e.target.value) || 0) } : q,
                          )
                        }
                        className="min-h-10 w-full rounded-lg border border-border bg-background px-2.5 py-1.5 font-mono text-sm"
                      />
                    </label>
                    <label className="space-y-1 text-xs font-medium text-muted-foreground">
                      <span>Đơn vị</span>
                      <input
                        type="text"
                        value={current.unit ?? ""}
                        onChange={(e) =>
                          updateCurrent((q) => (q.type === "numeric" ? { ...q, unit: e.target.value } : q))
                        }
                        className="min-h-10 w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm"
                      />
                    </label>
                  </div>
                )}

                <label className="block space-y-1 text-xs font-medium text-muted-foreground">
                  <span>Giải thích (tùy chọn)</span>
                  <input
                    type="text"
                    value={current.explanation ?? ""}
                    onChange={(e) => updateCurrent((q) => ({ ...q, explanation: e.target.value }))}
                    className="min-h-10 w-full rounded-xl border border-border bg-background px-3 py-1.5 text-sm text-foreground outline-none focus:border-primary"
                  />
                </label>
              </Card>

              {/* Cột phải: Live Preview */}
              <Card className="space-y-3">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <span className="font-heading text-sm font-bold text-foreground">Live Preview</span>
                  <Badge tone="neutral">Câu #{safeIdx + 1}</Badge>
                </div>
                <QuestionRenderer
                  question={current}
                  value={previewAnswer}
                  onChange={setPreviewAnswer}
                  shuffleSeed="builder-preview"
                />
              </Card>
            </div>
          )}

          {saveError && (
            <Card className="border-destructive/40 bg-destructive/10 py-3 text-sm text-destructive">{saveError}</Card>
          )}
          {saveMessage && (
            <Card className="border-success/40 bg-success/10 py-3 text-sm text-success">{saveMessage}</Card>
          )}

          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={handleDownloadJson}>
              <Download className="h-4 w-4" />
              Xuất file .json
            </Button>
            <Button variant="primary" onClick={() => void handleSaveToLibrary()}>
              <Save className="h-4 w-4" />
              Lưu vào Thư viện
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
