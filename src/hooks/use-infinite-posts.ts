"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

const KICH_THUOC_TRANG = 8;

export type BanTinKemPhuongTien = {
  id: string;
  content: string | null;
  created_at: string;
  author_id: string;
  visibility: string;
  post_media: {
    id: string;
    public_url: string;
    mime_type: string | null;
    sort_order: number;
  }[];
  profiles: {
    id: string;
    username: string | null;
    display_name: string | null;
    avatar_url: string | null;
  } | null;
};

export function useInfinitePosts() {
  return useInfiniteQuery({
    queryKey: ["feed-posts"],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const supabase = createClient();
      const start = pageParam * KICH_THUOC_TRANG;
      const end = start + KICH_THUOC_TRANG - 1;
      const { data, error } = await supabase
        .from("posts")
        .select(
          `
          id,
          content,
          created_at,
          author_id,
          visibility,
          post_media ( id, public_url, mime_type, sort_order ),
          profiles!posts_author_id_fkey ( id, username, display_name, avatar_url )
        `
        )
        .order("created_at", { ascending: false })
        .range(start, end);
      if (error) {
        console.warn("useInfinitePosts", error);
        throw error;
      }
      return (data ?? []) as BanTinKemPhuongTien[];
    },
    getNextPageParam: (lastPage, allPages) => (lastPage.length === KICH_THUOC_TRANG ? allPages.length : undefined),
  });
}
