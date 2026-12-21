-- ============================================================================
-- VineHouse / CorkNest – Supabase Datenbank-Schema mit Row Level Security (RLS)
-- Einmalig im Supabase SQL Editor einfügen und auf "Run" klicken.
-- ============================================================================

-- 1. Profile-Tabelle (Rolle & Anzeigename pro registriertem User)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

-- Hilfsfunktion: prüft, ob der aktuelle User Admin ist
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Automatisch ein Profil anlegen, wenn sich jemand registriert
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1)),
    'user'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Korken-Einträge (für alle sichtbar, nur angemeldete dürfen hinzufügen)
create table if not exists public.cork_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  author_name text not null,
  count integer not null check (count >= 1 and count <= 50),
  occasion text not null default 'Feierabend',
  mood text not null default 'super' check (mood in ('super', 'gut', 'entspannt')),
  comment text not null default '',
  created_at timestamptz not null default now()
);

-- 3. Kommentare zu einem Korken-Eintrag
create table if not exists public.cork_comments (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.cork_entries (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  author_name text not null,
  body text not null check (char_length(trim(body)) >= 1 and char_length(body) <= 500),
  created_at timestamptz not null default now()
);

-- 4. Herzchen-Likes (jeder User max. 1 Like pro Eintrag)
create table if not exists public.cork_likes (
  entry_id uuid not null references public.cork_entries (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (entry_id, user_id)
);

-- ============================================================================
-- Row Level Security (RLS) – Schutz vor Internet-Trolls
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.cork_entries enable row level security;
alter table public.cork_comments enable row level security;
alter table public.cork_likes enable row level security;

-- Explizite Tabellen-Rechte für anon (lesen) & authenticated (lesen + schreiben)
grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.cork_entries, public.cork_comments, public.cork_likes to anon, authenticated;
grant insert, update, delete on public.profiles, public.cork_entries, public.cork_comments, public.cork_likes to authenticated;

-- Profiles: Jeder darf Anzeigenamen lesen; nur eigener User darf Namen ändern; Admin alles
drop policy if exists "profiles_read_all" on public.profiles;
create policy "profiles_read_all" on public.profiles for select using (true);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (
    public.is_admin()
    or (
      auth.uid() = id
      and role = (select p.role from public.profiles p where p.id = auth.uid())
    )
  );

-- Cork Entries: Alle dürfen lesen; nur Angemeldete hinzufügen; nur Admin ändern/löschen
drop policy if exists "entries_read_all" on public.cork_entries;
create policy "entries_read_all" on public.cork_entries for select using (true);

drop policy if exists "entries_insert_auth" on public.cork_entries;
create policy "entries_insert_auth" on public.cork_entries for insert
  to authenticated with check (auth.uid() = user_id);

drop policy if exists "entries_update_admin" on public.cork_entries;
create policy "entries_update_admin" on public.cork_entries for update
  to authenticated using (public.is_admin());

drop policy if exists "entries_delete_admin" on public.cork_entries;
create policy "entries_delete_admin" on public.cork_entries for delete
  to authenticated using (public.is_admin());

-- Comments: Alle dürfen lesen; nur Angemeldete kommentieren; nur Admin löschen
drop policy if exists "comments_read_all" on public.cork_comments;
create policy "comments_read_all" on public.cork_comments for select using (true);

drop policy if exists "comments_insert_auth" on public.cork_comments;
create policy "comments_insert_auth" on public.cork_comments for insert
  to authenticated with check (auth.uid() = user_id);

drop policy if exists "comments_delete_admin" on public.cork_comments;
create policy "comments_delete_admin" on public.cork_comments for delete
  to authenticated using (public.is_admin());

-- Likes: Alle dürfen lesen; nur Angemeldete liken/entliken (eigenes Herz)
drop policy if exists "likes_read_all" on public.cork_likes;
create policy "likes_read_all" on public.cork_likes for select using (true);

drop policy if exists "likes_insert_auth" on public.cork_likes;
create policy "likes_insert_auth" on public.cork_likes for insert
  to authenticated with check (auth.uid() = user_id);

drop policy if exists "likes_delete_own" on public.cork_likes;
create policy "likes_delete_own" on public.cork_likes for delete
  to authenticated using (auth.uid() = user_id or public.is_admin());

-- ============================================================================
-- Dich selbst zum Admin machen (nach deiner ersten Registrierung ausführen):
-- update public.profiles set role = 'admin' where id = (
--   select id from auth.users where email = 'DEINE-EMAIL@DOMAIN.DE'
-- );
-- ============================================================================
