# Hướng dẫn triển khai — Mạng xã hội LmaoTech

Tài liệu này mô tả cách đưa frontend Next.js lên **Vercel** và cấu hình **Supabase** (Database, Auth, Storage, Realtime) cho dự án tại `Mang-xa-hoi-LmaoTech`.

## 1. Chuẩn bị Supabase

### 1.1. Tạo dự án

1. Đăng nhập [Supabase Dashboard](https://supabase.com/dashboard).
2. **New project** — chọn region gần người dùng, đặt mật khẩu database.

### 1.2. Chạy migration SQL

1. Vào **SQL Editor**.
2. Dán toàn bộ nội dung tệp `supabase/migrations/20260410000000_init.sql` và chạy.
3. Kiểm tra bảng trong **Table Editor** (`profiles`, `posts`, `messages`, …).

### 1.3. Storage — tạo bucket

Trong **Storage → New bucket**, tạo các bucket (có thể để **Public** cho MVP, hoặc Private + policy chi tiết):

| Bucket      | Mục đích              |
|------------|------------------------|
| `post-media` | Ảnh/video bài viết   |
| `chat-media` | Ảnh/video/ghi âm chat |
| `shorts`     | Video ngắn           |
| `avatars`    | Ảnh đại diện         |
| `covers`     | Ảnh bìa              |

**Lưu ý RLS Storage:** Thêm policy cho phép người dùng đã xác thực `upload/update/delete` theo tiền tố đường dẫn `folder = auth.uid()` hoặc theo bucket public — tuỳ mức bảo mật. Ứng dụng đang dùng **public URL** sau upload; nếu bucket private, cần chuyển sang **signed URL** và cập nhật code.

### 1.4. Realtime

1. Vào **Database → Replication** (hoặc Publication tùy phiên bản).
2. Bật Realtime cho các bảng cần thiết, tối thiểu: `messages`, (tuỳ chọn) `notifications`.

Nếu dùng publication SQL (phiên bản cũ), có thể bật tương đương trong Dashboard thay vì chạy lệnh SQL thủ công.

### 1.5. Authentication — URL và Google OAuth

1. **Authentication → URL configuration**:
   - **Site URL**: URL production Vercel, ví dụ `https://your-app.vercel.app`
   - **Redirect URLs** thêm:
     - `https://your-app.vercel.app/auth/callback`
     - `http://localhost:3000/auth/callback` (dev)

2. **Google provider**:
   - Tạo OAuth Client trong Google Cloud Console (loại Web).
   - **Authorized redirect URIs**: dùng **Callback URL** mà Supabase cung cấp trong phần Google provider.
   - Dán **Client ID / Secret** vào Supabase → **Authentication → Providers → Google** → bật.

3. **Email** provider: bật **Email**; cấu hình SMTP tuỳ chọn cho email xác nhận.

### 1.6. API keys

Trong **Project Settings → API**:

- `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
- `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Không đưa **service_role** vào frontend hoặc biến `NEXT_PUBLIC_*`.

---

#### 2. Triển khai Vercel

1. Đẩy mã lên GitHub/GitLab/Bitbucket (hoặc dùng Vercel CLI).
2. Vào [Vercel](https://vercel.com) → **Add New Project** → import repo.
3. **Framework Preset**: Next.js.
4. **Environment Variables** (Production / Preview):

   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   ```

5. **Deploy**.

Sau khi có domain (ví dụ `https://xxx.vercel.app`), cập nhật lại **Site URL** và **Redirect URLs** trong Supabase cho khớp.

---

## 3. Kiểm tra sau deploy

- Đăng ký / đăng nhập email.
- Đăng nhập Google (redirect về `/auth/callback`).
- Đăng bài có ảnh (bucket `post-media` + policy hợp lệ).
- Hai tab trình duyệt: gửi tin nhắn, kiểm tra Realtime.
- Đăng video ngắn (bucket `shorts`).
- Cập nhật avatar/cover (bucket `avatars`, `covers`).

---

## 4. Gợi ý bảo mật & vận hành

- Siết **RLS** cho Storage và các policy `conversation_members_insert` nếu cần chỉ mời thành viên qua RPC.
- Thêm **rate limiting** (Edge / API route) cho hành vi spam thông báo hoặc tin nhắn.
- Sao lưu định kỳ database (Supabase Pro plan hoặc export).
- Theo dõi **Logs** và **Auth → Users** trong Dashboard.

---

## 5. Xử lý sự cố thường gặp

| Hiện tượng | Hướng xử lý |
|------------|-------------|
| Lỗi RLS khi insert | Kiểm tra user đã đăng nhập; đọc lại policy trong migration. |
| Upload thất bại | Tên bucket phải khớp chính xác; policy Storage cho phép `insert`. |
| Realtime không nhận tin | Bật replication cho bảng `messages`; kiểm tra filter `conversation_id`. |
| Google redirect lỗi | Callback URL trùng khớp Google Console và Supabase; Site URL đúng domain. |

---

Chúc triển khai thành công.
