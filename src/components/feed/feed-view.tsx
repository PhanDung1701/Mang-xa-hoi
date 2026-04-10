"use client";

import { useEffect, useRef } from "react";
import { useInfinitePosts } from "@/hooks/use-infinite-posts";
import { PostComposer } from "./post-composer";
import { PostCard } from "./post-card";
import { Button } from "@/components/ui/button";

export function FeedView() {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, status, error, refetch } = useInfinitePosts();
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || !hasNextPage) return;
    const o = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) fetchNextPage();
      },
      { rootMargin: "200px" }
    );
    o.observe(el);
    return () => o.disconnect();
  }, [fetchNextPage, hasNextPage]);

  const baiViet = data?.pages.flat() ?? [];

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <PostComposer />
      {status === "pending" && <p className="text-center text-sm text-muted-foreground">Đang tải bản tin…</p>}
      {status === "error" && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm">
          <p>Không thể tải bản tin. Kiểm tra Supabase và SQL migration.</p>
          <p className="mt-1 text-muted-foreground">{error?.message}</p>
          <Button variant="outline" size="sm" className="mt-3" type="button" onClick={() => refetch()}>
            Thử lại
          </Button>
        </div>
      )}
      {baiViet.map((bai) => (
        <PostCard key={bai.id} bai={bai} />
      ))}
      <div ref={loadMoreRef} className="h-10">
        {isFetchingNextPage && (
          <p className="text-center text-xs text-muted-foreground">Đang tải thêm…</p>
        )}
      </div>
      {!hasNextPage && baiViet.length > 0 && (
        <p className="pb-8 text-center text-xs text-muted-foreground">Bạn đã xem hết bản tin gần đây.</p>
      )}
    </div>
  );
}
