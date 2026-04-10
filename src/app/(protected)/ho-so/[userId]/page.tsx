import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProfilePage } from "@/components/profile/profile-page";

export default async function HoSoNguoiDung({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;

  let supabase: Awaited<ReturnType<typeof createClient>>;
  try {
    supabase = await createClient();
  } catch {
    notFound();
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) notFound();

  const { data: profile, error } = await supabase.from("profiles").select("*").eq("id", userId).single();
  if (error || !profile) notFound();

  const { data: posts } = await supabase
    .from("posts")
    .select(
      `
      id, content, created_at, author_id, visibility,
      post_media ( public_url, mime_type )
    `
    )
    .eq("author_id", userId)
    .order("created_at", { ascending: false })
    .limit(24);

  const { data: shorts } = await supabase
    .from("shorts")
    .select("*")
    .eq("author_id", userId)
    .order("created_at", { ascending: false })
    .limit(24);

  return (
    <div>
      <h1 className="sr-only">Trang cá nhân</h1>
      <ProfilePage
        userId={userId}
        initialProfile={profile}
        initialPosts={(posts ?? []) as never}
        initialShorts={shorts ?? []}
        viewerId={user.id}
      />
    </div>
  );
}
