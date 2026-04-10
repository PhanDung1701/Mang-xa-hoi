"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/types/database";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

type NotificationRow = Database["public"]["Tables"]["notifications"]["Row"];

const nhanDien: Record<string, string> = {
  like: "đã thích bài viết của bạn",
  comment: "đã bình luận bài viết",
  follow: "đã bắt đầu theo dõi bạn",
  mention: "đã nhắc đến bạn",
  message: "đã gửi tin nhắn",
  short_like: "đã thích video ngắn của bạn",
};

export default function ThongBaoPage() {
  const [ds, setDs] = useState<NotificationRow[]>([]);

  async function tai() {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(80);
    setDs(data ?? []);
  }

  useEffect(() => {
    let channel: RealtimeChannel | null = null;
    const supabase = createClient();

    (async () => {
      await tai();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      channel = supabase
        .channel(`notifs:${user.id}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "notifications",
            filter: `user_id=eq.${user.id}`,
          },
          () => void tai()
        )
        .subscribe();
    })();

    return () => {
      if (channel) void supabase.removeChannel(channel);
    };
  }, []);

  async function danhDauDaDoc() {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("user_id", user.id)
      .is("read_at", null);
    await tai();
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Thông báo</h1>
        <Button type="button" variant="outline" size="sm" onClick={danhDauDaDoc}>
          Đánh dấu đã đọc
        </Button>
      </div>
      <Separator />
      <div className="space-y-2">
        {ds.map((n) => (
          <Card key={n.id} className={n.read_at ? "opacity-70" : ""}>
            <CardContent className="py-3 text-sm">
              <p>
                {n.actor_id ? (
                  <Link href={`/ho-so/${n.actor_id}`} className="font-medium hover:underline">
                    Người thực hiện
                  </Link>
                ) : (
                  <span className="font-medium">Hệ thống</span>
                )}{" "}
                {nhanDien[n.type] ?? "có hoạt động mới"} ·{" "}
                <span className="text-muted-foreground">{new Date(n.created_at).toLocaleString("vi-VN")}</span>
              </p>
            </CardContent>
          </Card>
        ))}
        {ds.length === 0 && <p className="text-sm text-muted-foreground">Chưa có thông báo.</p>}
      </div>
    </div>
  );
}
