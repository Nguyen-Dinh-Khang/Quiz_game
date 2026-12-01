/**
 * TÊN FILE: auth.ts
 * CÔNG DỤNG: Cấu hình Auth.js (NextAuth v5) với Google OAuth 1-click. Đọc toàn bộ secret từ process.env.*
 *            ở phía server và không gây crash khi chưa thiết lập biến môi trường (Local-only).
 * PHẠM VI DÙNG: Route /api/auth/[...nextauth] và middleware kiểm tra session ở server.
 */
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

/** Kiểm tra đủ cấu hình Google OAuth & AUTH_SECRET trên server. */
export function isAuthConfigured(): boolean {
  return Boolean(
    process.env.AUTH_SECRET?.trim() &&
      process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim(),
  );
}

const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim() || "local-placeholder-id";
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() || "local-placeholder-secret";

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET?.trim() || "local-only-dev-fallback-secret-do-not-use-in-prod",
  trustHost: true,
  providers: [
    Google({
      clientId: googleClientId,
      clientSecret: googleClientSecret,
    }),
  ],
  callbacks: {
    session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
      }
      return session;
    },
  },
});
