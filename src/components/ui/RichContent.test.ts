/**
 * TÊN FILE: RichContent.test.ts
 * CÔNG DỤNG: Kiểm thử component RichContent khi render các thẻ HTML dạng chuỗi thuần (như <html>, <body>),
 *            Markdown chuẩn, mã nguồn inline/block và chống XSS.
 * PHẠM VI DÙNG: Bộ test Vitest cho tầng UI.
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RichContent } from "./RichContent";

describe("RichContent", () => {
  it("hiển thị đầy đủ các thẻ HTML dạng chữ khi dùng trong đáp án (inline)", () => {
    const htmlOptions = ["<html>", "<body>", "<head>", "<title>"];

    for (const option of htmlOptions) {
      const markup = renderToStaticMarkup(
        createElement(RichContent, { content: option, inline: true }),
      );
      const escaped = option.replace(/</g, "&lt;").replace(/>/g, "&gt;");
      expect(markup).toContain(escaped);
    }
  });

  it("hiển thị thẻ HTML nằm lẫn trong câu văn và generic types", () => {
    const promptMarkup = renderToStaticMarkup(
      createElement(RichContent, {
        content: "Trong cây DOM, thẻ <html> nằm ngay dưới DOCUMENT.",
      }),
    );
    expect(promptMarkup).toContain("Trong cây DOM, thẻ &lt;html&gt; nằm ngay dưới DOCUMENT.");

    const genericMarkup = renderToStaticMarkup(
      createElement(RichContent, {
        content: "Kiểu dữ liệu List<String> và Map<K, V>",
        inline: true,
      }),
    );
    expect(genericMarkup).toContain("List&lt;String&gt;");
    expect(genericMarkup).toContain("Map&lt;K, V&gt;");
  });

  it("không thực thi thẻ script nguy hiểm (chống XSS)", () => {
    const markup = renderToStaticMarkup(
      createElement(RichContent, {
        content: "<script>alert('xss')</script>",
        inline: true,
      }),
    );
    expect(markup).not.toContain("<script>");
    expect(markup).toContain("&lt;script&gt;alert(&#x27;xss&#x27;)&lt;/script&gt;");
  });

  it("giữ nguyên Markdown chuẩn, inline code và code block", () => {
    const markdownMarkup = renderToStaticMarkup(
      createElement(RichContent, {
        content: "Thẻ `<html>` là **phần tử gốc**.",
      }),
    );
    expect(markdownMarkup).toContain("<code");
    expect(markdownMarkup).toContain("&lt;html&gt;");
    expect(markdownMarkup).toContain("<strong>phần tử gốc</strong>");

    const codeBlockMarkup = renderToStaticMarkup(
      createElement(RichContent, {
        content: "```html\n<html><body>Hi</body></html>\n```",
      }),
    );
    expect(codeBlockMarkup).toContain("<pre");
    expect(codeBlockMarkup).toContain("&lt;html&gt;&lt;body&gt;Hi&lt;/body&gt;&lt;/html&gt;");
  });

  it("xử lý an toàn chuỗi rỗng", () => {
    const markup = renderToStaticMarkup(
      createElement(RichContent, { content: "", inline: true }),
    );
    expect(markup).toContain("rich-content");
  });
});
