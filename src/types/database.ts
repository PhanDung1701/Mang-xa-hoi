export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string | null;
          display_name: string | null;
          avatar_url: string | null;
          cover_url: string | null;
          bio: string | null;
          theme_mode: string;
          accent_color: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          username?: string | null;
          display_name?: string | null;
          avatar_url?: string | null;
          cover_url?: string | null;
          bio?: string | null;
          theme_mode?: string;
          accent_color?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]> & {
          updated_at?: string;
        };
      };
      posts: {
        Row: {
          id: string;
          author_id: string;
          content: string | null;
          visibility: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          author_id: string;
          content?: string | null;
          visibility?: string;
        };
        Update: Partial<Database["public"]["Tables"]["posts"]["Insert"]>;
      };
      post_media: {
        Row: {
          id: string;
          post_id: string;
          storage_path: string;
          public_url: string;
          mime_type: string | null;
          sort_order: number;
          width: number | null;
          height: number | null;
          duration_seconds: number | null;
          created_at: string;
        };
        Insert: {
          post_id: string;
          storage_path: string;
          public_url: string;
          mime_type?: string | null;
          sort_order?: number;
          width?: number | null;
          height?: number | null;
          duration_seconds?: number | null;
        };
        Update: Partial<Database["public"]["Tables"]["post_media"]["Insert"]>;
      };
      post_likes: {
        Row: { post_id: string; user_id: string; created_at: string };
        Insert: { post_id: string; user_id: string };
        Update: never;
      };
      post_comments: {
        Row: {
          id: string;
          post_id: string;
          user_id: string;
          parent_id: string | null;
          content: string;
          created_at: string;
        };
        Insert: {
          post_id: string;
          user_id: string;
          parent_id?: string | null;
          content: string;
        };
        Update: Partial<Omit<Database["public"]["Tables"]["post_comments"]["Insert"], "post_id">>;
      };
      follows: {
        Row: {
          follower_id: string;
          following_id: string;
          created_at: string;
        };
        Insert: { follower_id: string; following_id: string };
        Update: never;
      };
      conversations: {
        Row: {
          id: string;
          type: string;
          title: string | null;
          created_by: string | null;
          last_message_at: string | null;
          created_at: string;
        };
        Insert: {
          type: string;
          title?: string | null;
          created_by?: string | null;
          last_message_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["conversations"]["Insert"]>;
      };
      conversation_members: {
        Row: {
          conversation_id: string;
          user_id: string;
          role: string;
          joined_at: string;
          last_read_at: string | null;
        };
        Insert: {
          conversation_id: string;
          user_id: string;
          role?: string;
          last_read_at?: string | null;
        };
        Update: Partial<
          Omit<Database["public"]["Tables"]["conversation_members"]["Insert"], "conversation_id" | "user_id">
        >;
      };
      messages: {
        Row: {
          id: string;
          conversation_id: string;
          sender_id: string;
          type: string;
          body: string | null;
          media_path: string | null;
          media_url: string | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          conversation_id: string;
          sender_id: string;
          type?: string;
          body?: string | null;
          media_path?: string | null;
          media_url?: string | null;
          metadata?: Json;
        };
        Update: Partial<Database["public"]["Tables"]["messages"]["Insert"]>;
      };
      shorts: {
        Row: {
          id: string;
          author_id: string;
          description: string | null;
          hashtags: string[] | null;
          video_path: string;
          video_url: string;
          duration_seconds: number | null;
          created_at: string;
        };
        Insert: {
          author_id: string;
          description?: string | null;
          hashtags?: string[] | null;
          video_path: string;
          video_url: string;
          duration_seconds?: number | null;
        };
        Update: Partial<Database["public"]["Tables"]["shorts"]["Insert"]>;
      };
      short_likes: {
        Row: { short_id: string; user_id: string; created_at: string };
        Insert: { short_id: string; user_id: string };
        Update: never;
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          actor_id: string | null;
          type: string;
          payload: Json;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          user_id: string;
          actor_id?: string | null;
          type: string;
          payload?: Json;
        };
        Update: { read_at?: string | null };
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
};
