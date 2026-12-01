/**
 * TÊN FILE: manifest.ts
 * CÔNG DỤNG: Khai báo Web App Manifest (PWA) chuẩn Next.js App Router cho phép cài Quiz Mastery Web
 *            như ứng dụng độc lập trên điện thoại và máy tính.
 * PHẠM VI DÙNG: Tự động phát hành tại `/manifest.webmanifest`.
 */
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Quiz Mastery — Hệ thống Kiểm tra & Củng cố Kiến thức",
    short_name: "Quiz Mastery",
    description: "Nạp đề JSON linh hoạt, học offline tốc độ 0ms với IndexedDB và đồng bộ đa thiết bị.",
    start_url: "/",
    display: "standalone",
    background_color: "#F0FDFA",
    theme_color: "#0D9488",
    lang: "vi",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
