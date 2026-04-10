# Luồng hoạt động hệ thống (tiếng Việt)

Tài liệu ngắn mô tả cách các thành phần **Mạng xã hội LmaoTech** phối hợp: Next.js (App Router), Supabase Auth/Postgres/Storage/Realtime.

## 1. Xác thực (Authentication)

1. Người dùng mở `/dang-ky` hoặc `/dang-nhap`.
2. Email/mật khẩu: Supabase `signUp` / `signInWithPassword`; phiên lưu trong cookie (middleware làm mới session).
3. Google: `signInWithOAuth` → chuyển hướng provider → Supabase trả `code` về `/auth/callback` → `exchangeCodeForSession`.
4. Trigger SQL `handle_new_user` (trong migration) tạo bản ghi `profiles` khớp `auth.users.id`. Ứng dụng có thể `upsert` thêm `username` sau đăng ký.

**Middleware** (`src/middleware.ts`): chặn các đường dẫn `(protected)` khi chưa có user; chuyển người đã đăng nhập ra khỏi trang auth (trừ callback).

## 2. Bản tin (Home Feed)

1. Trang `/ban-tin` tải vô hạn các `posts` kèm `post_media` và tiểu sử tác giả (`profiles`), sắp xếp theo `created_at`.
2. Tạo bài: insert `posts` → upload tệp lên bucket `post-media` → insert `post_media` với `public_url`.
3. Thích: insert/xoá `post_likes`; tạo `notifications` (type `like`) nếu không phải tự thích.
4. Bình luận: insert `post_comments`; thông báo type `comment`.
5. Chia sẻ: sao chép liên kết (deep link tới `#postId` trên `/ban-tin`).

RLS đảm bảo bài `followers` chỉ đọc được nếu người xem đang follow tác giả (hàm `is_following`).

## 3. Trang cá nhân (Profile)

1. Server component `/ho-so/[userId]` tải `profiles`, danh sách `posts` và `shorts` của user.
2. Chủ sở hữu có thể sửa bio, `theme_mode`, `accent_color`, `username`, `display_name`; upload avatar/cover lên bucket tương ứng.
3. Thuộc tính `data-profile-theme` + CSS toàn cục giúp **sáng/tối cục bộ** theo tuỳ chọn hồ sơ (không ép toàn app trừ khi người dùng tự đổi theme chung).
4. Khách có **Theo dõi / Bỏ theo** (`follows`) và **Nhắn tin** (tìm hoặc tạo hội thoại 1-1 rồi mở `/tin-nhan?with=`).

## 4. Chat thời gian thực

1. Danh sách hội thoại: các `conversation_id` từ `conversation_members` của user hiện tại.
2. Hội thoại 1-1: hàm `timHoacTaoChatRieng` tìm nhóm 2 người đã có hoặc tạo `conversations` + 2 dòng thành viên.
3. Nhóm: tạo `conversations` type `group`, thêm thành viên (MVP: chỉ admin tạo; có thể mở rộng mời thành viên).
4. Tin nhắn: insert `messages` (`text`, `image`, `video`, `audio`, `emoji`). Cập nhật `conversations.last_message_at` (policy `conversations_update_member`).
5. Realtime: kênh `postgres_changes` lọc `conversation_id` để UI cập nhật ngay.

## 5. Video ngắn (Shorts)

1. Upload video lên bucket `shorts`, insert `shorts` với `hashtags[]` và mô tả.
2. Giao diện dọc: vùng cuộn `snap-y`; mỗi video dùng `IntersectionObserver` (qua `useInView` của Framer Motion) để **play/pause** khi vào/khỏi khung nhìn.
3. Thích: bảng `short_likes` + thông báo `short_like`.

## 6. Thông báo & tìm kiếm

- **Thông báo:** bảng `notifications`; trang `/thong-bao` đăng ký Realtime (lọc `user_id`). Nút “Đánh dấu đã đọc” cập nhật `read_at`.
- **Tìm kiếm:** `/tim-kiem` truy vấn `profiles` với `ilike` trên `username` và `display_name`.

## 7. Biến môi trường

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Thiếu biến: middleware bỏ qua refresh session; trang chủ vẫn hiện landing; các thao tác client báo lỗi thân thiện.

---

Tài liệu này bổ sung cho `README.md` (chạy local) và `DEPLOY.md` (Vercel + Supabase production).
