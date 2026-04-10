"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { MessageCircle, UserPlus, UserMinus } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { taiTapLenBucket } from "@/lib/storage";
import { timHoacTaoChatRieng } from "@/lib/chat";
import type { Database } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { taoThongBao } from "@/lib/notifications";
import { useRouter } from "next/navigation";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];
type Post = Database["public"]["Tables"]["posts"]["Row"] & {
  post_media: { public_url: string; mime_type: string | null }[];
};
type Short = Database["public"]["Tables"]["shorts"]["Row"];

export function ProfilePage({
  userId,
  initialProfile,
  initialPosts,
  initialShorts,
  viewerId,
}: {
  userId: string;
  initialProfile: Profile;
  initialPosts: Post[];
  initialShorts: Short[];
  viewerId: string;
}) {
  const router = useRouter();
  const laChuSoHuu = viewerId === userId;

  const [profile, setProfile] = useState(initialProfile);
  const [dangTheoDoi, setDangTheoDoi] = useState(false);

  useEffect(() => {
    setProfile(initialProfile);
  }, [initialProfile]);

  useEffect(() => {
    (async () => {
      if (laChuSoHuu) return;
      const supabase = createClient();
      const { data } = await supabase
        .from("follows")
        .select("follower_id")
        .eq("follower_id", viewerId)
        .eq("following_id", userId)
        .maybeSingle();
      setDangTheoDoi(!!data);
    })();
  }, [laChuSoHuu, userId, viewerId]);

  const accentStyle = useMemo(
    () =>
      ({
        "--profile-accent": profile.accent_color ?? "#2563eb",
      }) as React.CSSProperties,
    [profile.accent_color]
  );

  async function toggleFollow() {
    try {
      const supabase = createClient();
      if (dangTheoDoi) {
        await supabase.from("follows").delete().eq("follower_id", viewerId).eq("following_id", userId);
        setDangTheoDoi(false);
        toast.message("Đã bỏ theo dõi");
      } else {
        await supabase.from("follows").insert({ follower_id: viewerId, following_id: userId });
        setDangTheoDoi(true);
        await taoThongBao(supabase, {
          user_id: userId,
          actor_id: viewerId,
          type: "follow",
          payload: {},
        });
        toast.success("Đã theo dõi");
      }
    } catch {
      toast.error("Không cập nhật được theo dõi");
    }
  }

  async function moChat() {
    try {
      const supabase = createClient();
      const conv = await timHoacTaoChatRieng(supabase, viewerId, userId);
      if (conv) router.push(`/tin-nhan?with=${encodeURIComponent(userId)}`);
    } catch {
      toast.error("Không mở được chat");
    }
  }

  async function luuHoSo() {
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("profiles")
        .update({
          bio: profile.bio,
          theme_mode: profile.theme_mode,
          accent_color: profile.accent_color,
          display_name: profile.display_name,
          username: profile.username,
        })
        .eq("id", userId);
      if (error) throw error;
      toast.success("Đã lưu hồ sơ");
      router.refresh();
    } catch {
      toast.error("Không lưu được");
    }
  }

  async function taiAnh(loai: "avatar" | "cover", file: File) {
    try {
      const supabase = createClient();
      const path = `${userId}/${loai}/${crypto.randomUUID()}_${file.name}`;
      const bucket = loai === "avatar" ? "avatars" : "covers";
      const { publicUrl } = await taiTapLenBucket(supabase, bucket, path, file);
      const capNhat =
        loai === "avatar" ? { avatar_url: publicUrl } : ({ cover_url: publicUrl } as Partial<Profile>);
      const { error } = await supabase.from("profiles").update(capNhat).eq("id", userId);
      if (error) throw error;
      setProfile((p) => ({ ...p, ...capNhat }));
      toast.success("Đã cập nhật ảnh");
    } catch {
      toast.error("Tải ảnh thất bại");
    }
  }

  const ten = profile.display_name ?? profile.username ?? "Người dùng";

  return (
    <div
      className="space-y-6"
      data-profile-theme={profile.theme_mode === "system" ? undefined : profile.theme_mode}
      style={accentStyle}
    >
      <div className="relative h-40 w-full overflow-hidden rounded-xl bg-muted md:h-52">
        {profile.cover_url ? (
          <Image src={profile.cover_url} alt="" fill className="object-cover" priority />
      ) : (
        <div className="h-full w-full bg-gradient-to-br from-primary/30 to-primary/5" />
      )}
      </div>

      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex items-end gap-4">
          <div className="relative -mt-14 h-28 w-28 overflow-hidden rounded-full border-4 border-background bg-muted shadow">
            {profile.avatar_url ? (
              <Image src={profile.avatar_url} alt="" fill className="object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-2xl font-bold">{ten.slice(0, 2)}</div>
            )}
          </div>
          <div>
            <h1 className="text-2xl font-bold">{ten}</h1>
            {profile.username && <p className="text-muted-foreground">@{profile.username}</p>}
            {profile.bio && <p className="mt-2 max-w-prose text-sm">{profile.bio}</p>}
          </div>
        </div>
        {!laChuSoHuu && (
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant={dangTheoDoi ? "secondary" : "default"} onClick={toggleFollow}>
              {dangTheoDoi ? (
                <>
                  <UserMinus className="mr-1 h-4 w-4" />
                  Bỏ theo dõi
                </>
              ) : (
                <>
                  <UserPlus className="mr-1 h-4 w-4" />
                  Theo dõi
                </>
              )}
            </Button>
            <Button type="button" variant="outline" onClick={moChat}>
              <MessageCircle className="mr-1 h-4 w-4" />
              Nhắn tin
            </Button>
          </div>
        )}
      </div>

      {laChuSoHuu && (
        <Card>
          <CardContent className="space-y-4 pt-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label>Ảnh đại diện</Label>
                <Input
                  type="file"
                  accept="image/*"
                  className="mt-1"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void taiAnh("avatar", f);
                  }}
                />
              </div>
              <div>
                <Label>Ảnh bìa</Label>
                <Input
                  type="file"
                  accept="image/*"
                  className="mt-1"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void taiAnh("cover", f);
                  }}
                />
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label>Tên hiển thị</Label>
                <Input
                  className="mt-1"
                  value={profile.display_name ?? ""}
                  onChange={(e) => setProfile((p) => ({ ...p, display_name: e.target.value }))}
                />
              </div>
              <div>
                <Label>Tên người dùng</Label>
                <Input
                  className="mt-1"
                  value={profile.username ?? ""}
                  onChange={(e) => setProfile((p) => ({ ...p, username: e.target.value }))}
                />
              </div>
            </div>
            <div>
              <Label>Tiểu sử</Label>
              <Textarea
                className="mt-1"
                value={profile.bio ?? ""}
                onChange={(e) => setProfile((p) => ({ ...p, bio: e.target.value }))}
              />
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <Label>Giao diện trang cá nhân</Label>
                <select
                  className="mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                  value={profile.theme_mode}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, theme_mode: e.target.value as Profile["theme_mode"] }))
                  }
                >
                  <option value="system">Theo hệ thống</option>
                  <option value="light">Sáng</option>
                  <option value="dark">Tối</option>
                </select>
              </div>
              <div>
                <Label>Màu nhấn</Label>
                <Input
                  type="color"
                  className="mt-1 h-9 w-full cursor-pointer p-1"
                  value={profile.accent_color ?? "#2563eb"}
                  onChange={(e) => setProfile((p) => ({ ...p, accent_color: e.target.value }))}
                />
              </div>
              <div className="flex items-end">
                <Button type="button" className="w-full" onClick={luuHoSo}>
                  Lưu hồ sơ
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="bai-viet">
        <TabsList>
          <TabsTrigger value="bai-viet">Bài viết</TabsTrigger>
          <TabsTrigger value="video">Video ngắn</TabsTrigger>
        </TabsList>
        <TabsContent value="bai-viet" className="mt-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {initialPosts.map((p) => {
              const anh = p.post_media?.[0];
              return (
                <Card key={p.id} className="overflow-hidden">
                  <Link href={`/ban-tin#${p.id}`}>
                    <CardContent className="p-0">
                      {anh?.mime_type?.startsWith("video") ? (
                        <video src={anh.public_url} className="aspect-square w-full bg-black object-cover" muted />
                      ) : anh ? (
                        <div className="relative aspect-square w-full bg-muted">
                          <Image src={anh.public_url} alt="" fill className="object-cover" />
                        </div>
                      ) : (
                        <div className="aspect-square p-4 text-sm">{p.content}</div>
                      )}
                    </CardContent>
                  </Link>
                </Card>
              );
            })}
            {initialPosts.length === 0 && <p className="text-sm text-muted-foreground">Chưa có bài viết.</p>}
          </div>
        </TabsContent>
        <TabsContent value="video" className="mt-4">
          <div className="grid gap-3 sm:grid-cols-3">
            {initialShorts.map((s) => (
              <Link key={s.id} href="/video-ngan">
                <Card className="overflow-hidden">
                  <video src={s.video_url} className="aspect-[9/16] w-full bg-black object-cover" muted />
                </Card>
              </Link>
            ))}
            {initialShorts.length === 0 && <p className="text-sm text-muted-foreground">Chưa có video ngắn.</p>}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
