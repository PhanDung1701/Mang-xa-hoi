"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Paperclip, Smile, Users } from "lucide-react";
import { toast } from "sonner";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { taiTapLenBucket } from "@/lib/storage";
import { timHoacTaoChatRieng } from "@/lib/chat";
import type { Database } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const EmojiPicker = dynamic(() => import("emoji-picker-react"), { ssr: false });

type Conversation = Database["public"]["Tables"]["conversations"]["Row"];
type Message = Database["public"]["Tables"]["messages"]["Row"];

export function ChatMessenger({ withUserId }: { withUserId?: string | null }) {
  const [cuocTroChuyen, setCuocTroChuyen] = useState<Conversation[]>([]);
  const [dangChon, setDangChon] = useState<string | null>(null);
  const [tinNhan, setTinNhan] = useState<Message[]>([]);
  const [noiDung, setNoiDung] = useState("");
  const [moEmoji, setMoEmoji] = useState(false);
  const [ghiAm, setGhiAm] = useState(false);
  const kenhRealtime = useRef<RealtimeChannel | null>(null);
  const refCuon = useRef<HTMLDivElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const tepTaiLenRef = useRef<HTMLInputElement | null>(null);

  const taiCuocTroChuyen = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { data: thanhVien } = await supabase
      .from("conversation_members")
      .select("conversation_id")
      .eq("user_id", user.id);
    const ids = [...new Set((thanhVien ?? []).map((t) => t.conversation_id))];
    if (ids.length === 0) {
      setCuocTroChuyen([]);
      return;
    }
    const { data: conv } = await supabase
      .from("conversations")
      .select("*")
      .in("id", ids)
      .order("created_at", { ascending: false });
    setCuocTroChuyen(conv ?? []);
  }, []);

  const taiTinNhan = useCallback(async (conversationId: string) => {
    const supabase = createClient();
    const { data } = await supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true });
    setTinNhan(data ?? []);
    requestAnimationFrame(() => {
      refCuon.current?.scrollTo({ top: refCuon.current.scrollHeight, behavior: "smooth" });
    });
  }, []);

  useEffect(() => {
    void taiCuocTroChuyen();
  }, [taiCuocTroChuyen]);

  useEffect(() => {
    (async () => {
      if (!withUserId) return;
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;
        const conv = await timHoacTaoChatRieng(supabase, user.id, withUserId);
        if (conv) {
          setDangChon(conv.id);
          await taiCuocTroChuyen();
        }
      } catch {
        toast.error("Không mở được cuộc trò chuyện");
      }
    })();
  }, [withUserId, taiCuocTroChuyen]);

  useEffect(() => {
    if (!dangChon) return;
    void taiTinNhan(dangChon);

    const supabase = createClient();
    if (kenhRealtime.current) {
      void supabase.removeChannel(kenhRealtime.current);
    }
    const ch = supabase
      .channel(`chat:${dangChon}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${dangChon}` },
        (payload) => {
          const m = payload.new as Message;
          setTinNhan((c) => [...c, m]);
          requestAnimationFrame(() => {
            refCuon.current?.scrollTo({ top: refCuon.current.scrollHeight, behavior: "smooth" });
          });
        }
      )
      .subscribe();
    kenhRealtime.current = ch;
    return () => {
      void supabase.removeChannel(ch);
    };
  }, [dangChon, taiTinNhan]);

  async function guiVanBan() {
    if (!dangChon || !noiDung.trim()) return;
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { error } = await supabase.from("messages").insert({
        conversation_id: dangChon,
        sender_id: user.id,
        type: "text",
        body: noiDung.trim(),
      });
      if (error) throw error;
      await supabase.from("conversations").update({ last_message_at: new Date().toISOString() }).eq("id", dangChon);
      setNoiDung("");
    } catch {
      toast.error("Không gửi được tin nhắn");
    }
  }

  async function guiFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !dangChon) return;
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const path = `${user.id}/${dangChon}/${crypto.randomUUID()}_${file.name}`;
      const bucket = "chat-media";
      const { publicUrl } = await taiTapLenBucket(supabase, bucket, path, file);
      const laVideo = file.type.startsWith("video");
      const { error } = await supabase.from("messages").insert({
        conversation_id: dangChon,
        sender_id: user.id,
        type: laVideo ? "video" : "image",
        media_url: publicUrl,
        media_path: path,
      });
      if (error) throw error;
      await supabase.from("conversations").update({ last_message_at: new Date().toISOString() }).eq("id", dangChon);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Lỗi tải tệp";
      toast.error(msg);
    } finally {
      e.target.value = "";
    }
  }

  async function batDauGhiAm() {
    if (!dangChon || ghiAm) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size) chunksRef.current.push(ev.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        try {
          const supabase = createClient();
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (!user || !dangChon) return;
          const path = `${user.id}/${dangChon}/${crypto.randomUUID()}.webm`;
          const { publicUrl } = await taiTapLenBucket(supabase, "chat-media", path, blob, {
            contentType: blob.type,
          });
          await supabase.from("messages").insert({
            conversation_id: dangChon,
            sender_id: user.id,
            type: "audio",
            media_url: publicUrl,
            media_path: path,
            metadata: { mime: blob.type },
          });
          await supabase.from("conversations").update({ last_message_at: new Date().toISOString() }).eq("id", dangChon);
        } catch {
          toast.error("Không gửi được ghi âm");
        } finally {
          setGhiAm(false);
          recorderRef.current = null;
        }
      };
      rec.start();
      recorderRef.current = rec;
      setGhiAm(true);
      toast.message("Đang ghi âm — bấm lần nữa để dừng và gửi");
    } catch {
      toast.error("Trình duyệt không cho phép microphone");
    }
  }

  function dungGhiAm() {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
  }

  async function taoNhom(tieuDe: string) {
    if (!tieuDe.trim()) return;
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data: conv, error } = await supabase
        .from("conversations")
        .insert({ type: "group", title: tieuDe.trim(), created_by: user.id })
        .select("*")
        .single();
      if (error || !conv) throw error;
      await supabase.from("conversation_members").insert({ conversation_id: conv.id, user_id: user.id, role: "admin" });
      setDangChon(conv.id);
      await taiCuocTroChuyen();
      toast.success("Đã tạo nhóm");
    } catch {
      toast.error("Không tạo được nhóm");
    }
  }

  return (
    <div className="grid min-h-[70vh] gap-4 md:grid-cols-[280px_1fr]">
      <Card className="flex flex-col p-2">
        <div className="mb-2 flex items-center justify-between gap-2 px-2 pt-2">
          <span className="text-sm font-semibold">Hội thoại</span>
          <TaoNhomButton onCreate={taoNhom} />
        </div>
        <Separator />
        <ScrollArea className="mt-2 flex-1 pr-2">
          <div className="space-y-1">
            {cuocTroChuyen.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setDangChon(c.id)}
                className={`w-full rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                  dangChon === c.id ? "bg-muted font-medium" : "hover:bg-muted/60"
                }`}
              >
                {c.type === "group" ? c.title ?? "Nhóm" : "Trò chuyện riêng"}
              </button>
            ))}
            {cuocTroChuyen.length === 0 && (
              <p className="px-2 py-4 text-xs text-muted-foreground">Chưa có hội thoại. Mở chat từ trang cá nhân.</p>
            )}
          </div>
        </ScrollArea>
      </Card>

      <Card className="flex flex-col">
        <div ref={refCuon} className="flex-1 space-y-3 overflow-y-auto p-4">
          {!dangChon && <p className="text-sm text-muted-foreground">Chọn một cuộc trò chuyện bên trái.</p>}
          {tinNhan.map((m) => (
            <div key={m.id} className={`flex ${m.type === "text" ? "" : "flex-col gap-1"}`}>
              {m.type === "text" && <p className="rounded-2xl bg-muted px-3 py-2 text-sm">{m.body}</p>}
              {m.type === "image" && m.media_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.media_url} alt="" className="max-h-64 rounded-lg object-contain" />
              )}
              {m.type === "video" && m.media_url && (
                <video src={m.media_url} controls className="max-h-72 rounded-lg bg-black" />
              )}
              {m.type === "audio" && m.media_url && <audio src={m.media_url} controls className="w-full max-w-sm" />}
              {m.type === "emoji" && <span className="text-3xl">{m.body}</span>}
            </div>
          ))}
        </div>
        <Separator />
        <div className="flex flex-wrap items-end gap-2 p-3">
          <div className="relative">
            <Button type="button" size="icon" variant="outline" onClick={() => setMoEmoji((x) => !x)}>
              <Smile className="h-4 w-4" />
            </Button>
            {moEmoji && (
              <div className="absolute bottom-10 left-0 z-50">
                <EmojiPicker
                  onEmojiClick={(emoji) => {
                    setNoiDung((s) => s + emoji.emoji);
                    setMoEmoji(false);
                  }}
                />
              </div>
            )}
          </div>
          <input
            ref={tepTaiLenRef}
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={guiFile}
          />
          <Button type="button" size="icon" variant="outline" onClick={() => tepTaiLenRef.current?.click()}>
            <Paperclip className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant={ghiAm ? "destructive" : "outline"}
            onClick={() => (ghiAm ? dungGhiAm() : batDauGhiAm())}
          >
            <Mic className="h-4 w-4" />
          </Button>
          <Input
            className="min-w-[200px] flex-1"
            placeholder="Nhập tin nhắn…"
            value={noiDung}
            onChange={(e) => setNoiDung(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && guiVanBan()}
          />
          <Button type="button" onClick={guiVanBan}>
            Gửi
          </Button>
        </div>
      </Card>
    </div>
  );
}

function TaoNhomButton({ onCreate }: { onCreate: (t: string) => void }) {
  const [open, setOpen] = useState(false);
  const [tieuDe, setTieuDe] = useState("");
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="secondary">
          <Users className="mr-1 h-4 w-4" />
          Nhóm
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tạo nhóm chat</DialogTitle>
        </DialogHeader>
        <Input placeholder="Tên nhóm" value={tieuDe} onChange={(e) => setTieuDe(e.target.value)} />
        <Button
          type="button"
          onClick={() => {
            onCreate(tieuDe);
            setTieuDe("");
            setOpen(false);
          }}
        >
          Tạo
        </Button>
      </DialogContent>
    </Dialog>
  );
}
