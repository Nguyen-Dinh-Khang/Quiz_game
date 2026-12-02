/**
 * TÊN FILE: FillBlankRenderer.tsx
 * CÔNG DỤNG: Plugin hiển thị câu hỏi `fill_blank` — phân tách các ký hiệu {{1}}, {{2}} thành ô nhập
 *            trực tiếp trong đoạn văn, hiển thị phản hồi đúng/sai và danh sách đáp án chấp nhận cho từng ô.
 * PHẠM VI DÙNG: Đăng ký trong QuestionRenderer.tsx.
 */
"use client";

import { Fragment, useMemo } from "react";
import { RichContent } from "@/components/ui/RichContent";
import { isStringRecord, normalizeText } from "@/engine/text";
import type { FillBlankQuestion } from "@/types/question";
import type { QuestionRendererProps } from "./types";

const PLACEHOLDER_REGEX = /(\{\{\d+\}\})/g;

export function FillBlankRenderer({
  question,
  value,
  onChange,
  disabled = false,
  revealAnswer = false,
}: QuestionRendererProps<FillBlankQuestion>) {
  const answersMap = useMemo<Record<string, string>>(
    () => (isStringRecord(value) ? value : {}),
    [value],
  );
  const blanksByIndex = useMemo(
    () => new Map(question.blanks.map((b) => [b.index, b])),
    [question.blanks],
  );
  const segments = useMemo(() => question.prompt.split(PLACEHOLDER_REGEX), [question.prompt]);

  function handleBlankChange(index: number, nextText: string) {
    if (disabled) return;
    onChange({ ...answersMap, [String(index)]: nextText });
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

          let isBlankCorrect = false;
          if (revealAnswer && blank) {
            const caseSensitive = blank.caseSensitive === true;
            const norm = normalizeText(current, caseSensitive);
            isBlankCorrect =
              norm.length > 0 && blank.accepted.some((a) => normalizeText(a, caseSensitive) === norm);
          }

          const borderClass = !revealAnswer
            ? "border-border focus:border-primary"
            : isBlankCorrect
              ? "border-success bg-success/10"
              : "border-destructive bg-destructive/10";

          return (
            <input
              key={i}
              type="text"
              value={current}
              disabled={disabled}
              aria-label={`Ô trống số ${index}`}
              placeholder={`Ô (${index})`}
              onChange={(e) => handleBlankChange(index, e.target.value)}
              className={`mx-1.5 inline-block min-h-10 w-40 rounded-lg border bg-card px-3 py-1 font-mono text-sm text-foreground outline-none transition-colors focus:ring-2 focus:ring-primary/40 disabled:opacity-90 sm:w-48 ${borderClass}`}
            />
          );
        })}
      </div>

      {revealAnswer && (
        <div className="rounded-xl border border-border bg-muted/60 p-3.5 text-sm">
          <p className="mb-1.5 font-semibold text-foreground">Đáp án chấp nhận cho từng ô:</p>
          <ul className="space-y-1 text-muted-foreground">
            {[...question.blanks]
              .sort((a, b) => a.index - b.index)
              .map((blank) => (
                <li key={blank.index} className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-semibold text-foreground">({blank.index})</span>
                  <span>{blank.accepted.join(" / ")}</span>
                  {blank.caseSensitive && (
                    <span className="rounded bg-accent/15 px-1.5 py-0.5 text-xs text-accent">
                      Phân biệt hoa thường
                    </span>
                  )}
                </li>
              ))}
          </ul>
        </div>
      )}
    </div>
  );
}
