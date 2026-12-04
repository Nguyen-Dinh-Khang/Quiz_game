/**
 * TÊN FILE: route-handler.ts
 * CÔNG DỤNG: Helper chuẩn hóa Response Envelope (`{ success, message, data, meta? }`), bắt lỗi tập trung
 *            cho AppError / ZodError và kiểm tra phiên đăng nhập ở Server.
 * PHẠM VI DÙNG: Các Route Handlers trong `src/app/api/*`.
 */
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { auth, isAuthConfigured } from "../config/auth";
import { AppError } from "../utils/app-error";

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: { page: number; limit: number; total: number };
}

/** Trả JSON thành công theo chuẩn Response Envelope. */
export function okResponse<T>(
  data: T,
  message = "Thành công",
  meta?: ApiEnvelope<T>["meta"],
  status = 200,
) {
  const body: ApiEnvelope<T> = meta ? { success: true, message, data, meta } : { success: true, message, data };
  return NextResponse.json(body, { status });
}

/** Xử lý lỗi tập trung cho Route Handler (AppError, ZodError hoặc lỗi không lường trước). */
export function handleApiError(err: unknown) {
  if (err instanceof AppError) {
    return NextResponse.json(
      { success: false, message: err.message, data: { errorCode: err.errorCode } },
      { status: err.statusCode },
    );
  }
  if (err instanceof ZodError) {
    return NextResponse.json(
      {
        success: false,
        message: "Dữ liệu đầu vào không hợp lệ.",
        data: { errorCode: "VALIDATION_ERROR", issues: err.issues },
      },
      { status: 400 },
    );
  }
  console.error("[API_ERROR]", err);
  return NextResponse.json(
    { success: false, message: "Lỗi máy chủ nội bộ.", data: { errorCode: "INTERNAL_ERROR" } },
    { status: 500 },
  );
}

/** Lấy userId từ session đã xác thực trên Server; ném AppError(401) nếu chưa đăng nhập. */
export async function requireAuthUserId(): Promise<string> {
  if (!isAuthConfigured()) {
    throw new AppError(503, "AUTH_NOT_CONFIGURED", "Chưa cấu hình Google OAuth trên máy chủ.");
  }
  const session = await auth();
  const userId = session?.user?.id || session?.user?.email;
  if (!userId) {
    throw new AppError(401, "UNAUTHORIZED", "Vui lòng đăng nhập Google để sử dụng Cloud Sync.");
  }
  return userId;
}
