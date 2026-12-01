/**
 * TÊN FILE: route.ts (/api/auth/[...nextauth])
 * CÔNG DỤNG: Route Handler chuẩn của Auth.js (NextAuth v5) xử lý luồng đăng nhập/đăng xuất Google OAuth.
 * PHẠM VI DÙNG: Endpoint `/api/auth/*`.
 */
import { handlers } from "@/server/config/auth";

export const { GET, POST } = handlers;
