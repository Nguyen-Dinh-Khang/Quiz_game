# HƯỚNG DẪN THIẾT LẬP THỦ CÔNG & TRIỂN KHAI (MANUAL SETUP GUIDE)

> Tài liệu này tổng hợp toàn bộ các bước thiết lập thủ công mà AI Agent không thể tự làm thay bạn (tạo tài khoản đám mây, lấy API keys/secrets, cấu hình `.env.local` và deploy lên Vercel).
>
> **Lưu ý quan trọng:** Ứng dụng chạy hoàn hảo **100% Local-First (IndexedDB)** ngay cả khi bạn **chưa** thiết lập các bước Cloud bên dưới.

---

## PHẦN 1: Chạy trên máy cá nhân (Local)

1. Mở terminal tại thư mục dự án:
   ```bash
   cd quiz-app
   ```
2. Chạy chế độ phát triển (Dev):
   ```bash
   npm run dev
   ```
   Hoặc chạy bản tối ưu tốc độ cao (giống môi trường production Vercel):
   ```bash
   npm run build && npm run start
   ```
3. Mở trình duyệt tại `http://localhost:3000`.
4. Kiểm tra nhanh trạng thái hệ thống tại `http://localhost:3000/api/health` (sẽ báo `"mode": "local-only"` khi chưa có `.env.local`).

---

## PHẦN 2: Bật Đồng bộ Đa Thiết Bị (MongoDB Atlas + Google OAuth)

### Bước 1 — Tạo Database miễn phí trên MongoDB Atlas (Free Tier M0)
1. Đăng ký / đăng nhập tại [https://www.mongodb.com/atlas](https://www.mongodb.com/atlas).
2. Chọn **Build a Database** → chọn gói **M0 Free** (Region gần nhất, ví dụ Singapore `ap-southeast-1`).
3. Trong mục **Database Access**: Tạo 1 Database User (username + password, chọn quyền *Read and write to any database*).
4. Trong mục **Network Access**: Chọn **Add IP Address** → chọn **Allow Access from Anywhere (`0.0.0.0/0`)** (bắt buộc vì Vercel Serverless dùng IP động).
5. Bấm **Connect** → **Drivers (Node.js)** → sao chép chuỗi kết nối `MONGODB_URI`, thay `<password>` bằng mật khẩu bạn vừa tạo và thêm tên DB `quiz_mastery` trước dấu `?`:
   ```text
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/quiz_mastery?retryWrites=true&w=majority
   ```

### Bước 2 — Tạo Google OAuth 2.0 Client (Đăng nhập 1-click)
1. Truy cập [https://console.cloud.google.com/apis/credentials](https://console.cloud.google.com/apis/credentials).
2. Tạo Project mới (hoặc chọn Project có sẵn) → cấu hình **OAuth consent screen** (chọn External, điền tên ứng dụng *Quiz Mastery* và email của bạn).
3. Vào **Credentials** → **Create Credentials** → **OAuth client ID** → Application type: **Web application**.
4. Thêm **Authorized JavaScript origins**:
   - `http://localhost:3000`
   - `https://<ten-mien-vercel-cua-ban>.vercel.app` (thêm sau khi deploy Vercel)
5. Thêm **Authorized redirect URIs**:
   - `http://localhost:3000/api/auth/callback/google`
   - `https://<ten-mien-vercel-cua-ban>.vercel.app/api/auth/callback/google`
6. Lưu lại **Client ID** (`GOOGLE_CLIENT_ID`) và **Client Secret** (`GOOGLE_CLIENT_SECRET`).

### Bước 3 — Tạo file `.env.local` tại `quiz-app/.env.local`
1. Copy file `quiz-app/.env.example` thành `quiz-app/.env.local`.
2. Sinh chuỗi bí mật `AUTH_SECRET` bằng 1 trong 2 lệnh:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```
3. Điền đầy đủ 4 biến vào `quiz-app/.env.local` (**tuyệt đối không gắn tiền tố `NEXT_PUBLIC_` và không commit lên Git**):
   ```env
   MONGODB_URI=mongodb+srv://...
   AUTH_SECRET=...
   GOOGLE_CLIENT_ID=...
   GOOGLE_CLIENT_SECRET=...
   ```
4. Khởi động lại server (`npm run dev` hoặc `npm run start`), mở `http://localhost:3000/api/health` xác nhận `"mode": "cloud"`, sau đó vào `/settings` bấm **Đăng nhập bằng Google** để bắt đầu đồng bộ!

---

## PHẦN 3: Triển khai lên Vercel (Production + PWA)

1. Đẩy mã nguồn lên GitHub / GitLab / Bitbucket (file `.gitignore` đã loại trừ `node_modules`, `.next`, `.env.local`).
2. Đăng nhập [https://vercel.com](https://vercel.com) → **Add New Project** → chọn repository của bạn.
3. Trong mục **Root Directory**: chọn **`quiz-app`**.
4. Trong mục **Environment Variables**: nhập đúng 4 biến `MONGODB_URI`, `AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`.
5. Bấm **Deploy**. Sau khi có domain `https://<ten-du-an>.vercel.app`, quay lại Google Cloud Console (Bước 2.4 & 2.5) thêm URL thật đó vào Authorized Origins & Redirect URIs.
6. **Cài đặt PWA trên điện thoại / máy tính:** Truy cập domain Vercel bằng Chrome/Edge/Safari → bấm biểu tượng **Install App / Thêm vào Màn hình chính** để dùng offline như ứng dụng gốc.

---

## PHẦN 4: Dọn dẹp (Tùy chọn)

Mọi gói thư viện chỉ nằm cục bộ trong `quiz-app/node_modules` (không cài global). Nếu muốn dọn cache tạm của npm trên máy:
```bash
npm cache clean --force
```
