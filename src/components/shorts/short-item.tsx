"use client";

import { useEffect, useRef } from "react";
import { useInView } from "framer-motion";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { taoThongBao } from "@/lib/notifications";
import type { Database } from "@/types/database";
import { Button } from "@/components/ui/button";

type Short = Database["public"]["Tables"]["shorts"]["Row"];

export function ShortItem({ video, authorLabel }: { video: Short; authorLabel?: string }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const inView = useInView(ref, { amount: 0.65 });

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (inView) {
      void el.play().catch(() => {
        el.muted = true;
        void el.play();
      });
    } else {
      el.pause();
    }
  }, [inView]);

  async function toggleThich() {
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data: existing } = await supabase
        .from("short_likes")
        .select("short_id")
        .eq("short_id", video.id)
        .eq("user_id", user.id)
        .maybeSingle();
      if (existing) {
        await supabase.from("short_likes").delete().eq("short_id", video.id).eq("user_id", user.id);
        toast.message("Đã bỏ thích");
      } else {
        await supabase.from("short_likes").insert({ short_id: video.id, user_id: user.id });
        if (video.author_id !== user.id) {
          await taoThongBao(supabase, {
            user_id: video.author_id,
            actor_id: user.id,
            type: "short_like",
            payload: { short_id: video.id },
          });
        }
        toast.success("Đã thích");
      }
    } catch {
      toast.error("Không cập nhật được thích");
    }
  }

  return (
    <div ref={ref} className="relative flex h-full w-full flex-col items-center justify-center bg-black">
      <video
        ref={videoRef}
        src={video.video_url}
        className="max-h-full max-w-full object-contain"
        loop
        playsInline
        controls={false}
        muted
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-6 text-white">
        <p className="pointer-events-auto text-sm font-medium">{authorLabel ?? "Người sáng tạo"}</p>
        {video.description && <p className="mt-1 text-sm text-white/90">{video.description}</p>}
        {video.hashtags && video.hashtags.length > 0 && (
          <p className="mt-2 text-xs text-cyan-300">{video.hashtags.map((h) => `#${h}`).join(" ")}</p>
        )}
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="pointer-events-auto mt-4 gap-1"
          onClick={toggleThich}
        >
          <Heart className="h-4 w-4" />
          Thích
        </Button>
      </div>
    </div>
  );
}
