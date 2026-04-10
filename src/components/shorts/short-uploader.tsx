"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { taiTapLenBucket } from "@/lib/storage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function ShortUploader({ onDone }: { onDone?: () => void }) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [moTa, setMoTa] = useState("");
  const [hashtagStr, setHashtagStr] = useState("");
  const [loading, setLoading] = useState(false);

  async function taiLen() {
    const file = fileRef.current?.files?.[0];
    if (!file) {
      toast.message("Chọn file video ngắn");
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const path = `${user.id}/shorts/${crypto.randomUUID()}_${file.name}`;
      const { publicUrl } = await taiTapLenBucket(supabase, "shorts", path, file);
      const tags = hashtagStr
        .split(/[\s,]+/)
        .map((t) => t.replace(/^#/, "").trim())
        .filter(Boolean);
      const { error } = await supabase.from("shorts").insert({
        author_id: user.id,
        description: moTa.trim() || null,
        hashtags: tags,
        video_path: path,
        video_url: publicUrl,
      });
      if (error) throw error;
      toast.success("Đã đăng video ngắn");
      setMoTa("");
      setHashtagStr("");
      if (fileRef.current) fileRef.current.value = "";
      onDone?.();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Lỗi tải lên";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Đăng video ngắn</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <Label>Tệp video</Label>
          <Input ref={fileRef} type="file" accept="video/*" className="mt-1" />
        </div>
        <div>
          <Label>Mô tả</Label>
          <Textarea value={moTa} onChange={(e) => setMoTa(e.target.value)} className="mt-1 min-h-[72px]" />
        </div>
        <div>
          <Label>Hashtag (cách nhau bằng dấu cách hoặc phẩy)</Label>
          <Input value={hashtagStr} onChange={(e) => setHashtagStr(e.target.value)} placeholder="#haihuoc #xuuhuong" className="mt-1" />
        </div>
        <Button type="button" disabled={loading} onClick={taiLen}>
          {loading ? "Đang tải…" : "Đăng"}
        </Button>
      </CardContent>
    </Card>
  );
}
