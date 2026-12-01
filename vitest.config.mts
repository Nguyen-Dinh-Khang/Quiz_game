/**
 * TÊN FILE: vitest.config.mts
 * CÔNG DỤNG: Cấu hình Vitest cho toàn bộ unit test của engine/, storage/ và server/services/.
 * PHẠM VI DÙNG: Lệnh `npm test` (vitest run).
 */
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
