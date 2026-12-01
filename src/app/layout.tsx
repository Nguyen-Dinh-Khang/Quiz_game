/**
 * TÊN FILE: layout.tsx
 * CÔNG DỤNG: Root Layout của Next.js App Router — nạp 3 font chữ (Plus Jakarta Sans, Inter, JetBrains Mono),
 *            chống nháy sáng FOUC khi tải Dark Mode và bọc AppShell.
 * PHẠM VI DÙNG: Toàn bộ ứng dụng Quiz Mastery Web.
 */
import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { AppShell } from "@/components/layout/AppShell";
import "katex/dist/katex.min.css";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  weight: ["600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Quiz Mastery — Hệ thống Kiểm tra & Củng cố Kiến thức",
  description:
    "Nạp đề JSON linh hoạt, làm bài offline tốc độ 0ms, đo độ tự tin và luyện lại câu sai ngẫu nhiên.",
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("quiz_mastery_theme");if(t==="dark"||t==="light"){document.documentElement.setAttribute("data-theme",t)}else if(window.matchMedia("(prefers-color-scheme: dark)").matches){document.documentElement.setAttribute("data-theme","dark")}}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      data-theme="light"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
