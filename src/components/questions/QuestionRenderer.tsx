/**
 * TÊN FILE: QuestionRenderer.tsx
 * CÔNG DỤNG: Bộ điều phối hiển thị đầy đủ 14 thể loại câu hỏi thực chiến theo nguyên tắc Plugin-First
 *            (tra cứu trong map renderer, không dùng if/else hay switch dài dòng).
 * PHẠM VI DÙNG: Màn hình Làm bài (/session/[id]) và Live Preview của Quiz Studio (/builder).
 */
"use client";

import type { ComponentType } from "react";
import type { AnswerValue, Question } from "@/types/question";
import { BucketSortRenderer } from "./BucketSortRenderer";
import { ComparisonMatrixRenderer } from "./ComparisonMatrixRenderer";
import { DropdownClozeRenderer } from "./DropdownClozeRenderer";
import { FillBlankRenderer } from "./FillBlankRenderer";
import { FlashcardRenderer } from "./FlashcardRenderer";
import { HotspotRenderer } from "./HotspotRenderer";
import { MatchingRenderer } from "./MatchingRenderer";
import { MultiChoiceRenderer } from "./MultiChoiceRenderer";
import { NumericRenderer } from "./NumericRenderer";
import { OrderingRenderer } from "./OrderingRenderer";
import { ParsonsBlocksRenderer } from "./ParsonsBlocksRenderer";
import { SingleChoiceRenderer } from "./SingleChoiceRenderer";
import { SpotTheErrorRenderer } from "./SpotTheErrorRenderer";
import { TrueFalseRenderer } from "./TrueFalseRenderer";
import type { QuestionRendererProps } from "./types";

type GenericRenderer = ComponentType<QuestionRendererProps<Question>>;

function registerRenderer<Q extends Question>(
  Component: ComponentType<QuestionRendererProps<Q>>,
): GenericRenderer {
  return function WrappedRenderer(props: QuestionRendererProps<Question>) {
    return <Component {...(props as QuestionRendererProps<Q>)} />;
  };
}

const QUESTION_RENDERERS: Record<string, GenericRenderer> = {
  single_choice: registerRenderer(SingleChoiceRenderer),
  multi_choice: registerRenderer(MultiChoiceRenderer),
  true_false: registerRenderer(TrueFalseRenderer),
  fill_blank: registerRenderer(FillBlankRenderer),
  matching: registerRenderer(MatchingRenderer),
  ordering: registerRenderer(OrderingRenderer),
  dropdown_cloze: registerRenderer(DropdownClozeRenderer),
  flashcard: registerRenderer(FlashcardRenderer),
  numeric: registerRenderer(NumericRenderer),
  spot_the_error: registerRenderer(SpotTheErrorRenderer),
  bucket_sort: registerRenderer(BucketSortRenderer),
  comparison_matrix: registerRenderer(ComparisonMatrixRenderer),
  hotspot: registerRenderer(HotspotRenderer),
  parsons_blocks: registerRenderer(ParsonsBlocksRenderer),
};

export interface DispatcherProps {
  question: Question;
  value: AnswerValue;
  onChange: (next: AnswerValue) => void;
  disabled?: boolean;
  revealAnswer?: boolean;
  shuffleSeed: string;
}

export function QuestionRenderer(props: DispatcherProps) {
  const Renderer = QUESTION_RENDERERS[props.question.type];
  if (!Renderer) {
    return (
      <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
        Thể loại câu hỏi &ldquo;{props.question.type}&rdquo; chưa có trình hiển thị.
      </div>
    );
  }
  return <Renderer {...props} />;
}
