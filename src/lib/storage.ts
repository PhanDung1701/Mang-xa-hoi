import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export async function taiTapLenBucket(
  supabase: SupabaseClient<Database>,
  bucket: string,
  duongDan: string,
  file: File | Blob,
  options?: { contentType?: string }
) {
  const { error } = await supabase.storage.from(bucket).upload(duongDan, file, {
    upsert: true,
    contentType: options?.contentType ?? (file instanceof File ? file.type : undefined),
  });
  if (error) throw error;
  const { data } = supabase.storage.from(bucket).getPublicUrl(duongDan);
  return { publicUrl: data.publicUrl, path: duongDan };
}
