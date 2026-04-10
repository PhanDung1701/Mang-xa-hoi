"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/types/database";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export default function TimKiemPage() {
  const [q, setQ] = useState("");
  const [ketQua, setKetQua] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);

  const tim = useCallback(async () => {
    const term = q.trim();
    if (term.length < 2) return;
    setLoading(true);
    try {
      const supabase = createClient();
      const like = `%${term}%`;
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .or(`username.ilike.${like},display_name.ilike.${like}`)
        .limit(30);
      setKetQua(data ?? []);
    } finally {
      setLoading(false);
    }
  }, [q]);

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Tìm kiếm người dùng</h1>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Tên người dùng hoặc tên hiển thị…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && tim()}
          />
        </div>
        <Button type="button" onClick={tim} disabled={loading}>
          {loading ? "Đang tìm…" : "Tìm"}
        </Button>
      </div>
      <div className="space-y-2">
        {ketQua.map((p) => {
          const ten = p.display_name ?? p.username ?? "Người dùng";
          return (
            <Link key={p.id} href={`/ho-so/${p.id}`}>
              <Card className="transition-colors hover:bg-muted/40">
                <CardContent className="flex items-center gap-3 py-3">
                  <Avatar>
                    <AvatarImage src={p.avatar_url ?? undefined} />
                    <AvatarFallback>{ten.slice(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">{ten}</p>
                    {p.username && <p className="text-xs text-muted-foreground">@{p.username}</p>}
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
        {ketQua.length === 0 && q.length >= 2 && !loading && (
          <p className="text-sm text-muted-foreground">Không có kết quả.</p>
        )}
      </div>
    </div>
  );
}
