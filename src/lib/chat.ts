import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/** Tìm hội thoại 1-1 đã có hoặc tạo mới giữa hai người dùng */
export async function timHoacTaoChatRieng(
  supabase: SupabaseClient<Database>,
  nguoiDungId: string,
  doiPhuongId: string
) {
  if (nguoiDungId === doiPhuongId) return null;

  const { data: cuaToi } = await supabase
    .from("conversation_members")
    .select("conversation_id")
    .eq("user_id", nguoiDungId);

  const ids = (cuaToi ?? []).map((r) => r.conversation_id);
  if (ids.length === 0) {
    return taoChatRiengMoi(supabase, nguoiDungId, doiPhuongId);
  }

  for (const cid of ids) {
    const { data: members } = await supabase.from("conversation_members").select("user_id").eq("conversation_id", cid);
    const u = new Set((members ?? []).map((m) => m.user_id));
    if (u.size === 2 && u.has(nguoiDungId) && u.has(doiPhuongId)) {
      const { data: conv } = await supabase.from("conversations").select("*").eq("id", cid).single();
      if (conv?.type === "direct") return conv;
    }
  }

  return taoChatRiengMoi(supabase, nguoiDungId, doiPhuongId);
}

async function taoChatRiengMoi(supabase: SupabaseClient<Database>, a: string, b: string) {
  const { data: conv, error: e1 } = await supabase
    .from("conversations")
    .insert({ type: "direct", created_by: a })
    .select("*")
    .single();
  if (e1 || !conv) throw e1 ?? new Error("Không tạo được hội thoại");

  const { error: e2 } = await supabase.from("conversation_members").insert([
    { conversation_id: conv.id, user_id: a, role: "member" },
    { conversation_id: conv.id, user_id: b, role: "member" },
  ]);
  if (e2) throw e2;
  return conv;
}
