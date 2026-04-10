"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { Home, MessageCircle, Search, UserRound, Video, Bell, LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Database } from "@/types/database";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

const muc = [
  { href: "/ban-tin", label: "Bản tin", icon: Home },
  { href: "/video-ngan", label: "Video ngắn", icon: Video },
  { href: "/tin-nhan", label: "Tin nhắn", icon: MessageCircle },
  { href: "/thong-bao", label: "Thông báo", icon: Bell },
  { href: "/tim-kiem", label: "Tìm kiếm", icon: Search },
];

export function AppShell({
  user,
  profile,
  children,
}: {
  user: User;
  profile: Profile | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const ten = profile?.display_name ?? profile?.username ?? user.email ?? "Bạn";

  async function dangXuat() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/dang-nhap");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen flex-col pb-16 md:pb-0">
      <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4">
          <Link href="/ban-tin" className="font-semibold text-primary">
            LmaoTech
          </Link>
          <nav className="hidden flex-1 items-center justify-center gap-1 md:flex">
            {muc.map((m) => {
              const Icon = m.icon;
              const active = pathname.startsWith(m.href);
              return (
                <Link
                  key={m.href}
                  href={m.href}
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {m.label}
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-9 w-9 rounded-full">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={profile?.avatar_url ?? undefined} alt="" />
                    <AvatarFallback>{ten.slice(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel>{ten}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href={`/ho-so/${user.id}`}>
                    <UserRound className="mr-2 h-4 w-4" />
                    Trang cá nhân
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={dangXuat}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Đăng xuất
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>

      <nav className="fixed bottom-0 left-0 right-0 z-40 flex border-t bg-background/95 pb-safe pt-2 md:hidden">
        {muc.map((m) => {
          const Icon = m.icon;
          const active = pathname.startsWith(m.href);
          return (
            <Link
              key={m.href}
              href={m.href}
              className={cn(
                "flex flex-1 flex-col items-center gap-1 py-2 text-[10px] font-medium",
                active ? "text-primary" : "text-muted-foreground"
              )}
            >
              <Icon className="h-5 w-5" />
              {m.label}
            </Link>
          );
        })}
        <Link
          href={`/ho-so/${user.id}`}
          className={cn(
            "flex flex-1 flex-col items-center gap-1 py-2 text-[10px] font-medium",
            pathname.startsWith("/ho-so") ? "text-primary" : "text-muted-foreground"
          )}
        >
          <UserRound className="h-5 w-5" />
          Hồ sơ
        </Link>
      </nav>
    </div>
  );
}
