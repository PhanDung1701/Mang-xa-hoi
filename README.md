# Mạng xã hội LmaoTech

Ứng dụng web mạng xã hội full-stack: bản tin đa phương tiện, theo dõi, thông báo, tìm kiếm, nhắn tin thời gian thực (1-1 & nhóm), video ngắn dạng dọc, và trang cá nhân tuỳ biến giao diện.

## Yêu cầu

- Node.js 20+ (khuyến nghị) và npm
- Một dự án [Supabase](https://supabase.com/) (PostgreSQL, Auth, Storage, Realtime)

## Cài đặt cục bộ

1. Sao chép tệp môi trường:

   ```bash
   copy .env.local.example .env.local
   ```

   Điền `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_ANON_KEY` từ Supabase.

2. Trong **SQL Editor** của Supabase, chạy nội dung tệp `supabase/migrations/20260410000000_init.sql`.

3. Tạo các **bucket** Storage (public hoặc có chính sách RLS phù hợp — xem `DEPLOY.md`):

   - `post-media`, `chat-media`, `shorts`, `avatars`, `covers`

4. Cài dependency và chạy dev:

   ```bash
   npm install
   npm run dev
   ```

5. Mở [http://localhost:3000](http://localhost:3000).

## Cấu trúc chính (`src/`)

- `app/` — Next.js App Router (tiếng Việt), nhóm `(auth)`, `(protected)`.
- `components/` — UI (shadcn-style), feed, chat, shorts, profile.
- `hooks/` — ví dụ vô hạn bản tin.
- `lib/supabase/` — client SSR (`@supabase/ssr`).
- `supabase/migrations/` — schema + RLS.

## Luồng tóm tắt

1. Người dùng đăng ký/đăng nhập (email hoặc Google) → Auth Supabase, bản ghi `profiles` (trigger + ứng dụng).
2. Bài viết: insert `posts` + `post_media`, tệp trên bucket `post-media`.
3. Tương tác: `post_likes`, `post_comments`, thông báo `notifications`.
4. Chat: `conversations`, `conversation_members`, `messages` + Realtime.
5. Video ngắn: bảng `shorts`, bucket `shorts`.
6. Hồ sơ: cập nhật `profiles` (bio, theme, accent, avatar, cover).

Chi tiết triển khai production: xem **`DEPLOY.md`**.

## Giấy phép

Dành cho mục đích học tập / nội bộ LmaoTech — tuỳ chỉnh theo nhu cầu của bạn.
