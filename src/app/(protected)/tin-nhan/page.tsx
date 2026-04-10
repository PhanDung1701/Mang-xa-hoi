import { ChatMessenger } from "@/components/chat/chat-messenger";

export default async function TinNhanPage({ searchParams }: { searchParams: Promise<{ with?: string }> }) {
  const sp = await searchParams;
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold tracking-tight">Tin nhắn</h1>
      <ChatMessenger withUserId={sp.with ?? null} />
    </div>
  );
}
