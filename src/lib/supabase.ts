import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  "https://njjpuiogfeagntcbgdpk.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "sb_publishable__kXBkf0csxSTrIEcLNLtGw_joCPmDKi";

/**
 * Öffentlicher Supabase-Client für das statische GitHub-Pages-Frontend.
 * Der Publishable Key ist öffentlich; die Sicherheit wird vollständig über
 * Row Level Security (RLS) in `supabase/schema.sql` erzwungen.
 */
export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export interface DbCorkEntry {
  id: string;
  user_id: string;
  author_name: string;
  count: number;
  occasion: string;
  mood: "super" | "gut" | "entspannt";
  comment: string;
  created_at: string;
}

export interface DbCorkComment {
  id: string;
  entry_id: string;
  user_id: string;
  author_name: string;
  body: string;
  created_at: string;
}

export interface DbCorkLike {
  entry_id: string;
  user_id: string;
}

export interface DbProfile {
  id: string;
  display_name: string;
  role: "user" | "admin";
}
