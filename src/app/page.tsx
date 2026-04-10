import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";

export default async function TrangChu() {
  let user = null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    user = data.user;
  } catch {
    /* thiếu env — hiển thị landing */
  }

  if (user) {
    redirect("/ban-tin");
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-background to-muted px-6">
      <div className="relative z-10 max-w-2xl text-center">
        <p className="mb-2 text-sm font-medium uppercase tracking-widest text-primary">LmaoTech</p>
        <h1 className="mb-4 text-4xl font-bold tracking-tight md:text-5xl">Mạng xã hội của riêng bạn</h1>
        <p className="mb-10 text-lg text-muted-foreground">
          Bài viết đa phương tiện, nhắn tin thời gian thực, video ngắn và trang cá nhân tuỳ biến — tất cả trong một nền
          tảng hiện đại.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Button asChild size="lg">
            <Link href="/dang-nhap">Đăng nhập</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/dang-ky">Tạo tài khoản</Link>
          </Button>
        </div>
        <p className="mt-8 text-xs text-muted-foreground">
          Cấu hình Supabase trong tệp <code className="rounded bg-muted px-1">.env.local</code> để kích hoạt đầy đủ tính
          năng.
        </p>
      </div>
    </main>
  );
}
