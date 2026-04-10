"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/types/database";
import { ShortItem } from "./short-item";

type Short = Database["public"]["Tables"]["shorts"]["Row"];

export function ShortsFeed({ refreshTrigger = 0 }: { refreshTrigger?: number }) {
  const [danhSach, setDanhSach] = useState<Short[]>([]);
  const [tacGia, setTacGia] = useState<Record<string, string>>({});

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data } = await supabase.from("shorts").select("*").order("created_at", { ascending: false }).limit(50);
      const list = data ?? [];
      setDanhSach(list);
      const ids = [...new Set(list.map((s) => s.author_id))];
      if (ids.length) {
        const { data: profs } = await supabase.from("profiles").select("id, display_name, username").in("id", ids);
        const map: Record<string, string> = {};
        (profs ?? []).forEach((p) => {
          map[p.id] = p.display_name ?? p.username ?? "Người dùng";
        });
        setTacGia(map);
      }
    })();
  }, [refreshTrigger]);

  if (danhSach.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
        Chưa có video ngắn. Hãy đăng tải bên dưới.
      </p>
    );
  }

  return (
    <div
      className="mx-auto h-[calc(100vh-10rem)] max-w-md snap-y snap-mandatory overflow-y-scroll rounded-xl border bg-black shadow-xl"
      tabIndex={0}
      aria-label="Luồng video ngắn — cuộn lên xuống để chuyển video"
    >
      {danhSach.map((v) => (
        <div key={v.id} className="h-[calc(100vh-10rem)] snap-start snap-always">
          <ShortItem video={v} authorLabel={tacGia[v.author_id]} />
        </div>
      ))}
    </div>
  );
}
