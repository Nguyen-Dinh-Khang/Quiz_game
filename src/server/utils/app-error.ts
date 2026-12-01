/**
 * TÊN FILE: app-error.ts
 * CÔNG DỤNG: Lớp lỗi nghiệp vụ chuẩn hóa AppError(statusCode, errorCode, message) dùng cho tầng Server.
 * PHẠM VI DÙNG: src/server/services/* và src/server/middlewares/route-handler.ts.
 */

export class AppError extends Error {
  readonly statusCode: number;
  readonly errorCode: string;

  constructor(statusCode: number, errorCode: string, message: string) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}
