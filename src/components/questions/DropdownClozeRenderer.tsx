/**
 * TÊN FILE: DropdownClozeRenderer.tsx
 * CÔNG DỤNG: Plugin hiển thị câu hỏi `dropdown_cloze` — nhúng trực tiếp các menu chọn (select)
 *            vào vị trí {{1}}, {{2}} trong đoạn văn theo phong cách IELTS/TOEIC.
 * PHẠM VI DÙNG: Đăng ký trong QuestionRenderer.tsx.
 */
"use client";

import { Fragment, useMemo } from "react";
import { RichContent } from "@/components/ui/RichContent";
import { isStringRecord } from "@/engine/text";
import type { DropdownClozeQuestion } from "@/types/question";
import type { QuestionRendererProps } from "./types";

const PLACEHOLDER_REGEX = /(\{\{\d+\}\})/g;

export function DropdownClozeRenderer({
  question,
  value,
  onChange,
  disabled = false,
  revealAnswer = false,
}: QuestionRendererProps<DropdownClozeQuestion>) {
  const answersMap = useMemo<Record<string, string>>(
    () => (isStringRecord(value) ? value : {}),
    [value],
  );
  const blanksByIndex = useMemo(
    () => new Map(question.blanks.map((b) => [b.index, b])),
    [question.blanks],
  );
  const segments = useMemo(() => question.prompt.split(PLACEHOLDER_REGEX), [question.prompt]);

  function handleSelect(index: number, nextOption: string) {
    if (disabled) return;
    onChange({ ...answersMap, [String(index)]: nextOption });
  }

  return (
    <div className="space-y-4">
      <div className="text-base leading-loose text-foreground sm:text-lg">
        {segments.map((part, i) => {
          const match = /^\{\{(\d+)\}\}$/.exec(part);
          if (!match) {
            if (!part) return null;
            const leadingSpace = /^\s/.test(part) ? " " : "";
            const trailingSpace = /\s$/.test(part) ? " " : "";
            return (
              <Fragment key={i}>
                {leadingSpace}
                <RichContent content={part.trim()} inline />
                {trailingSpace}
              </Fragment>
            );
          }

          const index = Number(match[1]);
          const blank = blanksByIndex.get(index);
          const current = answersMap[String(index)] ?? "";
          const isBlankCorrect = Boolean(blank && current === blank.answer);

          const toneClass = !revealAnswer
            ? "border-border focus:border-primary"
            : isBlankCorrect
              ? "border-success bg-success/10"
              : "border-destructive bg-destructive/10";

          return (
            <select
              key={i}
              value={current}
              disabled={disabled}
              aria-label={`Chọn từ cho ô số ${index}`}
              onChange={(e) => handleSelect(index, e.target.value)}
              className={`mx-1.5 inline-block min-h-10 cursor-pointer rounded-lg border bg-card px-2.5 py-1 text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-primary/40 disabled:cursor-default ${toneClass}`}
            >
              <option value="">({index}) Chọn...</option>
              {(blank?.options ?? []).map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          );
        })}
      </div>

      {revealAnswer && (
        <div className="rounded-xl border border-border bg-muted/60 p-3.5 text-sm">
          <p className="mb-1 font-semibold text-foreground">Đáp án chuẩn:</p>
          <ul className="space-y-1 text-muted-foreground">
            {[...question.blanks]
              .sort((a, b) => a.index - b.index)
              .map((b) => (
                <li key={b.index}>
                  <span className="font-mono font-semibold text-foreground">({b.index})</span> {b.answer}
                </li>
              ))}
          </ul>
        </div>
      )}
    </div>
  );
}
