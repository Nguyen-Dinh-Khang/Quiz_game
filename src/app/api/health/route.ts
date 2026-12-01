/**
 * TÊN FILE: route.ts (/api/health)
 * CÔNG DỤNG: Kiểm tra trạng thái hoạt động của máy chủ, kết nối MongoDB Atlas và cấu hình Auth.js.
 *            Đảm bảo không crash khi chạy Local-only (thiếu MONGODB_URI).
 * PHẠM VI DÙNG: Endpoint `GET /api/health`.
 */
import { isAuthConfigured } from "@/server/config/auth";
import { connectToDatabase, isMongoConfigured } from "@/server/config/db";
import { okResponse } from "@/server/middlewares/route-handler";

export async function GET() {
  const mongodbConfigured = isMongoConfigured();
  const authConfigured = isAuthConfigured();
  let mongodbConnected = false;

  if (mongodbConfigured) {
    try {
      const conn = await connectToDatabase();
      mongodbConnected = conn !== null && conn.connection.readyState === 1;
    } catch {
      mongodbConnected = false;
    }
  }

  const mode = mongodbConfigured && mongodbConnected && authConfigured ? "cloud" : "local-only";
  return okResponse(
    {
      mode,
      mongodbConfigured,
      mongodbConnected,
      authConfigured,
      timestamp: new Date().toISOString(),
    },
    mode === "cloud" ? "Cloud Sync đã sẵn sàng" : "Đang chạy ở chế độ Local-only (IndexedDB)",
  );
}
