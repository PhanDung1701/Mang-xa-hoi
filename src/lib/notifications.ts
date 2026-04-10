import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/types/database";

type LoaiThongBao = Database["public"]["Tables"]["notifications"]["Row"]["type"];

export async function taoThongBao(
  supabase: SupabaseClient<Database>,
  tin: {
    user_id: string;
    actor_id: string;
    type: LoaiThongBao;
    payload?: Json;
  }
) {
  if (tin.user_id === tin.actor_id) return;
  const { error } = await supabase.from("notifications").insert({
    user_id: tin.user_id,
    actor_id: tin.actor_id,
    type: tin.type,
    payload: tin.payload ?? {},
  });
  if (error && !error.message.includes("duplicate")) {
    console.warn("taoThongBao", error.message);
  }
}
