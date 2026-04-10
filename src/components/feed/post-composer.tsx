"use client";

import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Send } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { taiTapLenBucket } from "@/lib/storage";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function PostComposer() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const qc = useQueryClient();
  const [noiDung, setNoiDung] = useState("");
  const [fileChon, setFileChon] = useState<File[]>([]);
  const [hienThi, setHienThi] = useState<"public" | "followers">("public");
  const [loading, setLoading] = useState(false);

  async function dangBai(e: React.FormEvent) {
    e.preventDefault();
    if (!noiDung.trim() && fileChon.length === 0) {
      toast.message("Nhập nội dung hoặc chọn ảnh/video");
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        toast.error("Phiên đăng nhập không hợp lệ");
        return;
      }
      const { data: post, error: loiPost } = await supabase
        .from("posts")
        .insert({ author_id: user.id, content: noiDung.trim() || null, visibility: hienThi })
        .select("id")
        .single();
      if (loiPost || !post) throw loiPost ?? new Error("Không tạo được bài viết");

      let thuTu = 0;
      for (const file of fileChon) {
        const duongDan = `${user.id}/${post.id}/${crypto.randomUUID()}_${file.name}`;
        const { publicUrl, path } = await taiTapLenBucket(supabase, "post-media", duongDan, file);
        const { error: loiMedia } = await supabase.from("post_media").insert({
          post_id: post.id,
          storage_path: path,
          public_url: publicUrl,
          mime_type: file.type,
          sort_order: thuTu++,
        });
        if (loiMedia) throw loiMedia;
      }

      toast.success("Đã đăng bài");
      setNoiDung("");
      setFileChon([]);
      await qc.invalidateQueries({ queryKey: ["feed-posts"] });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Lỗi không xác định";
      toast.error(`Không thể đăng bài: ${msg}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Tạo bài viết mới</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={dangBai} className="space-y-3">
          <Textarea
            placeholder="Bạn đang nghĩ gì?"
            value={noiDung}
            onChange={(e) => setNoiDung(e.target.value)}
            className="min-h-[100px] resize-none"
          />
          {fileChon.length > 0 && (
            <ul className="text-sm text-muted-foreground">
              {fileChon.map((f) => (
                <li key={f.name + f.size}>{f.name}</li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              multiple
              className="hidden"
              onChange={(e) => setFileChon(Array.from(e.target.files ?? []))}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <ImagePlus className="mr-1 h-4 w-4" />
              Ảnh / video
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="secondary" size="sm">
                  Hiển thị: {hienThi === "public" ? "Công khai" : "Người theo dõi"}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => setHienThi("public")}>Công khai</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setHienThi("followers")}>Người theo dõi</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button type="submit" size="sm" disabled={loading} className="ml-auto">
              <Send className="mr-1 h-4 w-4" />
              {loading ? "Đang đăng…" : "Đăng"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
