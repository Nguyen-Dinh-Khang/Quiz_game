/**
 * TÊN FILE: RichContent.tsx
 * CÔNG DỤNG: Hiển thị nội dung Markdown, công thức toán KaTeX ($...$, $$...$$) và khối mã nguồn (Code Block),
 *            bắt buộc đi qua `rehype-sanitize` để chống XSS cho nội dung nạp từ file JSON người dùng.
 * PHẠM VI DÙNG: Các Question Renderer plugins, giải thích (explanation), gợi ý (hint) và Ghi chú cá nhân.
 */
"use client";

import ReactMarkdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import remarkMath from "remark-math";

interface MdastNode {
  type: string;
  value?: string;
  children?: MdastNode[];
}

const FLOW_CONTAINER_TYPES = new Set([
  "root",
  "blockquote",
  "listItem",
  "footnoteDefinition",
]);

/**
 * Chuyển đổi các node `html` trong cây Markdown (ví dụ `<html>`, `<body>`, `<String>`)
 * thành node `text` thuần để hiển thị nguyên văn thay vì bị `remark-rehype` lược bỏ,
 * đồng thời giữ nguyên an toàn chống XSS vì không parse/render thành DOM thật.
 *
 * @param node Node gốc hoặc node cha đang duyệt trong cây mdast.
 */
function convertHtmlNodesToText(node: MdastNode): void {
  if (!Array.isArray(node.children)) {
    return;
  }

  const isFlowContainer = FLOW_CONTAINER_TYPES.has(node.type);

  for (let i = 0; i < node.children.length; i += 1) {
    const child = node.children[i];
    if (child.type === "html") {
      const textNode: MdastNode = {
        type: "text",
        value: child.value ?? "",
      };
      // Các container cấp khối (root, blockquote, listItem) cần bọc text trong paragraph để render hợp lệ.
      node.children[i] = isFlowContainer
        ? { type: "paragraph", children: [textNode] }
        : textNode;
    } else {
      convertHtmlNodesToText(child);
    }
  }
}

/**
 * Remark plugin giữ nguyên thẻ HTML dạng văn bản thuần khi người dùng không bọc trong backtick.
 *
 * @returns Hàm transformer cho cây mdast.
 */
function remarkPreserveHtmlAsText() {
  return (tree: MdastNode) => {
    convertHtmlNodesToText(tree);
  };
}

/**
 * Mở rộng defaultSchema của rehype-sanitize để giữ lại các thẻ/thuộc tính MathML & KaTeX an toàn
 * trong khi vẫn loại bỏ hoàn toàn <script>, iframe, sự kiện on* và URL javascript:.
 */
const SANITIZE_SCHEMA = {
  ...defaultSchema,
  tagNames: [
    ...(defaultSchema.tagNames ?? []),
    "math",
    "semantics",
    "mrow",
    "mi",
    "mo",
    "mn",
    "msup",
    "msub",
    "msubsup",
    "mfrac",
    "msqrt",
    "mroot",
    "mtext",
    "mspace",
    "mtable",
    "mtr",
    "mtd",
    "annotation",
  ],
  attributes: {
    ...defaultSchema.attributes,
    span: [...(defaultSchema.attributes?.span ?? []), "className", "style", "ariaHidden"],
    div: [...(defaultSchema.attributes?.div ?? []), "className", "style"],
    code: [...(defaultSchema.attributes?.code ?? []), "className"],
    math: ["xmlns", "display"],
    annotation: ["encoding"],
  },
};

export interface RichContentProps {
  content: string;
  className?: string;
  inline?: boolean;
}

export function RichContent({ content, className = "", inline = false }: RichContentProps) {
  const Wrapper = inline ? "span" : "div";

  return (
    <Wrapper
      className={`rich-content break-words leading-relaxed ${inline ? "inline" : "space-y-2"} ${className}`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkMath, remarkPreserveHtmlAsText]}
        rehypePlugins={[rehypeKatex, [rehypeSanitize, SANITIZE_SCHEMA]]}
        components={{
          p: ({ children }) => (inline ? <span>{children}</span> : <p className="leading-relaxed">{children}</p>),
          pre: ({ children }) => (
            <pre className="overflow-x-auto rounded-xl border border-border bg-muted p-3.5 font-mono text-xs leading-relaxed text-foreground">
              {children}
            </pre>
          ),
          code: ({ children, className: codeClass }) => {
            const isBlock = Boolean(codeClass && codeClass.includes("language-"));
            if (isBlock) {
              return <code className="font-mono text-xs text-foreground">{children}</code>;
            }
            return (
              <code className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[0.88em] text-primary">
                {children}
              </code>
            );
          },
          ul: ({ children }) => <ul className="list-disc space-y-1 pl-5">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal space-y-1 pl-5">{children}</ol>,
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-primary/50 pl-3 italic text-muted-foreground">
              {children}
            </blockquote>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </Wrapper>
  );
}
