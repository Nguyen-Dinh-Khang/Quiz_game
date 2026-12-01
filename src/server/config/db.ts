/**
 * TÊN FILE: db.ts
 * CÔNG DỤNG: Kết nối Singleton MongoDB Atlas cache trên `globalThis` (tối ưu cho Vercel Serverless,
 *            tránh bùng nổ số kết nối tới Atlas Free Tier M0). Trả về null nếu thiếu MONGODB_URI (Local-only).
 * PHẠM VI DÙNG: Tầng Server (src/server/services/* và /api/health). TUYỆT ĐỐI không import vào Client.
 */
import mongoose, { type Mongoose } from "mongoose";

interface MongooseCache {
  conn: Mongoose | null;
  promise: Promise<Mongoose> | null;
}

declare global {
  var __mongooseCache: MongooseCache | undefined;
}

const cache: MongooseCache = globalThis.__mongooseCache ?? { conn: null, promise: null };
globalThis.__mongooseCache = cache;

/** Kiểm tra biến môi trường MONGODB_URI đã được cấu hình hay chưa. */
export function isMongoConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim().length > 0);
}

/**
 * Kết nối tới MongoDB Atlas (tái sử dụng kết nối đã cache trên globalThis).
 * @returns Instance Mongoose hoặc null nếu ứng dụng đang chạy Local-only (thiếu MONGODB_URI).
 */
export async function connectToDatabase(): Promise<Mongoose | null> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) return null;

  if (cache.conn) return cache.conn;

  if (!cache.promise) {
    cache.promise = mongoose.connect(uri, {
      bufferCommands: false,
      maxPoolSize: 5,
    });
  }

  try {
    cache.conn = await cache.promise;
    return cache.conn;
  } catch (err) {
    cache.promise = null;
    throw err;
  }
}
