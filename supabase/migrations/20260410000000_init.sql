-- Mang-xa-hoi-LmaoTech — Schema khởi tạo (chạy trong SQL Editor Supabase hoặc CLI)
-- Mở rộng: buckets Storage tạo thủ công: avatars, covers, post-media, chat-media, shorts

-- Enum / kiểu dùng text + check (đơn giản hoá migration)

create extension if not exists "pgcrypto";

-- profiles (gắn với auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique,
  display_name text,
  avatar_url text,
  cover_url text,
  bio text,
  theme_mode text not null default 'system' check (theme_mode in ('light', 'dark', 'system')),
  accent_color text default '#2563eb',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_username_lower on public.profiles (lower(username));

-- follows
create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  constraint follows_no_self check (follower_id <> following_id)
);

create index if not exists idx_follows_following on public.follows (following_id);

-- posts
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text,
  visibility text not null default 'public' check (visibility in ('public', 'followers')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_posts_author_created on public.posts (author_id, created_at desc);

create table if not exists public.post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  storage_path text not null,
  public_url text not null,
  mime_type text,
  sort_order int not null default 0,
  width int,
  height int,
  duration_seconds numeric,
  created_at timestamptz not null default now()
);

create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  parent_id uuid references public.post_comments(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_post_comments_post on public.post_comments (post_id, created_at);

create table if not exists public.post_shares (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- conversations & messages
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('direct', 'group')),
  title text,
  created_by uuid references public.profiles(id),
  last_message_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('member', 'admin')),
  joined_at timestamptz not null default now(),
  last_read_at timestamptz,
  primary key (conversation_id, user_id)
);

create index if not exists idx_conversation_members_user on public.conversation_members (user_id);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  type text not null default 'text' check (type in ('text', 'image', 'video', 'audio', 'emoji')),
  body text,
  media_path text,
  media_url text,
  metadata jsonb default '{}',
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation_created on public.messages (conversation_id, created_at);

-- shorts
create table if not exists public.shorts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  description text,
  hashtags text[] default '{}',
  video_path text not null,
  video_url text not null,
  duration_seconds numeric,
  created_at timestamptz not null default now()
);

create index if not exists idx_shorts_created on public.shorts (created_at desc);

create table if not exists public.short_likes (
  short_id uuid not null references public.shorts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (short_id, user_id)
);

-- notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  type text not null check (type in ('like', 'comment', 'follow', 'mention', 'message', 'short_like')),
  payload jsonb default '{}',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_created on public.notifications (user_id, created_at desc);

-- Trigger: tạo profile khi đăng ký
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do update set
    display_name = excluded.display_name,
    avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url),
    updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- updated_at
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_updated on public.profiles;
create trigger profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists posts_updated on public.posts;
create trigger posts_updated before update on public.posts
  for each row execute function public.set_updated_at();

-- RLS
alter table public.profiles enable row level security;
alter table public.follows enable row level security;
alter table public.posts enable row level security;
alter table public.post_media enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_comments enable row level security;
alter table public.post_shares enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.shorts enable row level security;
alter table public.short_likes enable row level security;
alter table public.notifications enable row level security;

-- profiles
create policy "profiles_select_all" on public.profiles for select using (true);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);

-- follows
create policy "follows_select" on public.follows for select using (true);
create policy "follows_insert_own" on public.follows for insert with check (auth.uid() = follower_id);
create policy "follows_delete_own" on public.follows for delete using (auth.uid() = follower_id);

-- helper: có follow không
create or replace function public.is_following(viewer uuid, author uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.follows f
    where f.follower_id = viewer and f.following_id = author
  );
$$;

-- posts: đọc public hoặc followers-only nếu đã follow
create policy "posts_select" on public.posts for select using (
  visibility = 'public'
  or author_id = auth.uid()
  or (
    visibility = 'followers'
    and public.is_following(auth.uid(), author_id)
  )
);

create policy "posts_insert_own" on public.posts for insert with check (auth.uid() = author_id);
create policy "posts_update_own" on public.posts for update using (auth.uid() = author_id);
create policy "posts_delete_own" on public.posts for delete using (auth.uid() = author_id);

-- post_media
create policy "post_media_select" on public.post_media for select using (
  exists (
    select 1 from public.posts p where p.id = post_id and (
      p.visibility = 'public'
      or p.author_id = auth.uid()
      or (p.visibility = 'followers' and public.is_following(auth.uid(), p.author_id))
    )
  )
);
create policy "post_media_insert_author" on public.post_media for insert with check (
  exists (select 1 from public.posts p where p.id = post_id and p.author_id = auth.uid())
);
create policy "post_media_delete_author" on public.post_media for delete using (
  exists (select 1 from public.posts p where p.id = post_id and p.author_id = auth.uid())
);

-- likes / comments / shares
create policy "post_likes_select" on public.post_likes for select using (true);
create policy "post_likes_insert_own" on public.post_likes for insert with check (auth.uid() = user_id);
create policy "post_likes_delete_own" on public.post_likes for delete using (auth.uid() = user_id);

create policy "post_comments_select" on public.post_comments for select using (
  exists (
    select 1 from public.posts p where p.id = post_id and (
      p.visibility = 'public' or p.author_id = auth.uid()
      or (p.visibility = 'followers' and public.is_following(auth.uid(), p.author_id))
    )
  )
);
create policy "post_comments_insert" on public.post_comments for insert with check (auth.uid() = user_id);
create policy "post_comments_delete_own" on public.post_comments for delete using (auth.uid() = user_id);

create policy "post_shares_select" on public.post_shares for select using (true);
create policy "post_shares_insert_own" on public.post_shares for insert with check (auth.uid() = user_id);

-- conversations / members
create policy "conversations_insert_creator" on public.conversations for insert
  with check (auth.uid() is not null and created_by = auth.uid());

create policy "conversation_members_select" on public.conversation_members for select using (
  exists (
    select 1 from public.conversation_members m2
    where m2.conversation_id = conversation_members.conversation_id
      and m2.user_id = auth.uid()
  )
);

create policy "conversation_members_insert" on public.conversation_members for insert with check (
  user_id = auth.uid()
  or exists (
    select 1 from public.conversations c
    where c.id = conversation_id and c.created_by = auth.uid()
  )
);

create policy "conversations_select_member" on public.conversations for select using (
  exists (
    select 1 from public.conversation_members m
    where m.conversation_id = id and m.user_id = auth.uid()
  )
);

create policy "conversations_update_member" on public.conversations for update using (
  exists (
    select 1 from public.conversation_members m
    where m.conversation_id = id and m.user_id = auth.uid()
  )
);

create policy "messages_select_member" on public.messages for select using (
  exists (
    select 1 from public.conversation_members m
    where m.conversation_id = messages.conversation_id and m.user_id = auth.uid()
  )
);
create policy "messages_insert_member" on public.messages for insert with check (
  auth.uid() = sender_id
  and exists (
    select 1 from public.conversation_members m
    where m.conversation_id = messages.conversation_id and m.user_id = auth.uid()
  )
);

-- shorts
create policy "shorts_select" on public.shorts for select using (true);
create policy "shorts_insert_own" on public.shorts for insert with check (auth.uid() = author_id);
create policy "shorts_delete_own" on public.shorts for delete using (auth.uid() = author_id);

create policy "short_likes_all" on public.short_likes for select using (true);
create policy "short_likes_insert_own" on public.short_likes for insert with check (auth.uid() = user_id);
create policy "short_likes_delete_own" on public.short_likes for delete using (auth.uid() = user_id);

-- notifications
create policy "notifications_select_own" on public.notifications for select using (auth.uid() = user_id);
create policy "notifications_update_own" on public.notifications for update using (auth.uid() = user_id);
create policy "notifications_insert_actor" on public.notifications for insert with check (
  auth.uid() = actor_id and user_id is not null and user_id <> auth.uid()
);

-- Realtime (bật trong Dashboard cho messages, notifications nếu cần)
-- alter publication supabase_realtime add table public.messages;

comment on table public.profiles is 'Hồ sơ người dùng — đồng bộ từ auth.users';
