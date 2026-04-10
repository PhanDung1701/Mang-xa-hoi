import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/app-shell";

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  let user = null;
  let profile = null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    user = data.user;
    if (user) {
      const { data: p } = await supabase.from("profiles").select("*").eq("id", user.id).single();
      profile = p;
    }
  } catch {
    redirect("/dang-nhap");
  }

  if (!user) {
    redirect("/dang-nhap");
  }

  return (
    <AppShell user={user} profile={profile}>
      {children}
    </AppShell>
  );
}
