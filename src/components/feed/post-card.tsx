"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Heart, MessageCircle, Share2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { taoThongBao } from "@/lib/notifications";
import type { BanTinKemPhuongTien } from "@/hooks/use-infinite-posts";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import Link from "next/link";

type BinhLuan = {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  profiles: { display_name: string | null; username: string | null } | null;
};

export function PostCard({ bai }: { bai: BanTinKemPhuongTien }) {
  const [thich, setThich] = useState(false);
  const [soThich, setSoThich] = useState(0);
  const [binhLuan, setBinhLuan] = useState<BinhLuan[]>([]);
  const [noiDungBL, setNoiDungBL] = useState("");
  const tacGia = bai.profiles;

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const supabase = createClient();
        const { count } = await supabase
          .from("post_likes")
          .select("*", { count: "exact", head: true })
          .eq("post_id", bai.id);
        const {
          data: { user },
        } = await supabase.auth.getUser();
        let daThich = false;
        if (user) {
          const { data: l } = await supabase
            .from("post_likes")
            .select("post_id")
            .eq("post_id", bai.id)
            .eq("user_id", user.id)
            .maybeSingle();
          daThich = !!l;
        }
        if (!ignore) {
          setSoThich(count ?? 0);
          setThich(daThich);
        }
      } catch {
        /* ignore */
      }
    })();
    return () => {
      ignore = true;
    };
  }, [bai.id]);

  async function taiBinhLuan() {
    const supabase = createClient();
    const { data } = await supabase
      .from("post_comments")
      .select(
        `
        id, content, created_at, user_id,
        profiles!post_comments_user_id_fkey(display_name, username)
      `
      )
      .eq("post_id", bai.id)
      .order("created_at", { ascending: true });
    setBinhLuan((data ?? []) as BinhLuan[]);
  }

  async function toggleThich() {
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      if (thich) {
        await supabase.from("post_likes").delete().eq("post_id", bai.id).eq("user_id", user.id);
        setThich(false);
        setSoThich((n) => Math.max(0, n - 1));
      } else {
        await supabase.from("post_likes").insert({ post_id: bai.id, user_id: user.id });
        setThich(true);
        setSoThich((n) => n + 1);
        if (bai.author_id !== user.id) {
          await taoThongBao(supabase, {
            user_id: bai.author_id,
            actor_id: user.id,
            type: "like",
            payload: { post_id: bai.id },
          });
        }
      }
    } catch {
      toast.error("Không cập nhật được lượt thích");
    }
  }

  async function guiBinhLuan() {
    if (!noiDungBL.trim()) return;
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { error } = await supabase.from("post_comments").insert({
        post_id: bai.id,
        user_id: user.id,
        content: noiDungBL.trim(),
      });
      if (error) throw error;
      if (bai.author_id !== user.id) {
        await taoThongBao(supabase, {
          user_id: bai.author_id,
          actor_id: user.id,
          type: "comment",
          payload: { post_id: bai.id },
        });
      }
      setNoiDungBL("");
      await taiBinhLuan();
      toast.success("Đã gửi bình luận");
    } catch {
      toast.error("Không gửi được bình luận");
    }
  }

  async function chiaSe() {
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        await supabase.from("post_shares").upsert({ post_id: bai.id, user_id: user.id });
      }
    } catch {
      /* bỏ qua ghi share nếu lỗi */
    }
    const url = typeof window !== "undefined" ? `${window.location.origin}/ban-tin#${bai.id}` : "";
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Đã sao chép liên kết bài viết");
    } catch {
      toast.message(url);
    }
  }

  const ten = tacGia?.display_name ?? tacGia?.username ?? "Người dùng";

  return (
    <Card id={bai.id}>
      <CardHeader className="flex flex-row items-start gap-3 space-y-0 pb-2">
        <Link href={`/ho-so/${bai.author_id}`}>
          <Avatar className="h-10 w-10">
            <AvatarImage src={tacGia?.avatar_url ?? undefined} alt="" />
            <AvatarFallback>{ten.slice(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/ho-so/${bai.author_id}`} className="font-semibold hover:underline">
              {ten}
            </Link>
            <span className="text-xs text-muted-foreground">
              {new Date(bai.created_at).toLocaleString("vi-VN")}
            </span>
          </div>
          <p className="mt-1 whitespace-pre-wrap text-sm">{bai.content}</p>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {bai.post_media?.map((m) =>
          m.mime_type?.startsWith("video") ? (
            <video key={m.id} src={m.public_url} controls className="max-h-[480px] w-full rounded-lg bg-black" />
          ) : (
            <div key={m.id} className="relative aspect-video w-full overflow-hidden rounded-lg bg-muted">
              <Image src={m.public_url} alt="" fill className="object-contain" sizes="(max-width: 768px) 100vw, 640px" />
            </div>
          )
        )}
      </CardContent>
      <Separator />
      <CardFooter className="flex flex-wrap gap-2 pt-3">
        <motion.div whileTap={{ scale: 0.92 }}>
          <Button
            variant={thich ? "secondary" : "ghost"}
            size="sm"
            className="gap-1"
            type="button"
            onClick={toggleThich}
          >
            <Heart className={`h-4 w-4 ${thich ? "fill-red-500 text-red-500" : ""}`} />
            Thích {soThich > 0 ? `(${soThich})` : ""}
          </Button>
        </motion.div>

        <Dialog>
          <DialogTrigger asChild>
            <Button variant="ghost" size="sm" className="gap-1" onClick={taiBinhLuan}>
              <MessageCircle className="h-4 w-4" />
              Bình luận
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[85vh]">
            <DialogHeader>
              <DialogTitle>Bình luận</DialogTitle>
            </DialogHeader>
            <ScrollArea className="h-[320px] pr-3">
              <div className="space-y-3">
                {binhLuan.map((c) => (
                  <div key={c.id} className="text-sm">
                    <span className="font-medium">
                      {c.profiles?.display_name ?? c.profiles?.username ?? "Ẩn danh"}
                    </span>
                    <p className="text-muted-foreground">{c.content}</p>
                  </div>
                ))}
                {binhLuan.length === 0 && <p className="text-sm text-muted-foreground">Chưa có bình luận.</p>}
              </div>
            </ScrollArea>
            <div className="flex gap-2">
              <Input
                placeholder="Viết bình luận…"
                value={noiDungBL}
                onChange={(e) => setNoiDungBL(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && guiBinhLuan()}
              />
              <Button type="button" onClick={guiBinhLuan}>
                Gửi
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Button variant="ghost" size="sm" className="gap-1" type="button" onClick={chiaSe}>
          <Share2 className="h-4 w-4" />
          Chia sẻ
        </Button>
      </CardFooter>
    </Card>
  );
}
