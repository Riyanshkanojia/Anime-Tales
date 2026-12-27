-- Anime-tales Database Schema
-- Run this migration in your Supabase SQL Editor or via Supabase CLI (`supabase db push`).
-- Enforces one active verdict per user per anime, RLS ownership, and server-side verdict aggregation.

create extension if not exists "pgcrypto";

-- =============================================================================
-- 1. PROFILES
-- =============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique not null check (char_length(trim(username)) >= 2 and char_length(username) <= 32),
  avatar_url text,
  created_at timestamptz not null default now()
);

-- Automatically create a profile row when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_name text;
begin
  base_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'viewer'
  );
  -- Ensure length and uniqueness fallback
  base_name := left(regexp_replace(base_name, '[^a-zA-Z0-9_.-]', '', 'g'), 24);
  if char_length(base_name) < 2 then
    base_name := 'viewer';
  end if;

  insert into public.profiles (id, username, avatar_url)
  values (
    new.id,
    case
      when exists (select 1 from public.profiles p where lower(p.username) = lower(base_name))
        then left(base_name, 20) || '_' || substr(replace(new.id::text, '-', ''), 1, 6)
      else base_name
    end,
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =============================================================================
-- 2. UPDATED_AT HELPER
-- =============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- =============================================================================
-- 3. ANIME_VOTES (One active verdict per user per anime)
-- =============================================================================
create table if not exists public.anime_votes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  anime_id integer not null check (anime_id > 0),
  verdict text not null check (verdict in ('PERFECTION', 'GO_FOR_IT', 'TIME_PASS', 'SKIP')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint anime_votes_user_anime_unique unique (user_id, anime_id)
);

create index if not exists idx_anime_votes_anime_id on public.anime_votes (anime_id);
create index if not exists idx_anime_votes_user_id on public.anime_votes (user_id);
create index if not exists idx_anime_votes_verdict on public.anime_votes (anime_id, verdict);

drop trigger if exists trg_anime_votes_updated_at on public.anime_votes;
create trigger trg_anime_votes_updated_at
  before update on public.anime_votes
  for each row execute function public.set_updated_at();

-- =============================================================================
-- 4. REVIEWS
-- =============================================================================
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  anime_id integer not null check (anime_id > 0),
  review_text text not null check (char_length(trim(review_text)) >= 5 and char_length(review_text) <= 2000),
  is_spoiler boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reviews_user_anime_unique unique (user_id, anime_id)
);

create index if not exists idx_reviews_anime_id on public.reviews (anime_id, created_at desc);
create index if not exists idx_reviews_user_id on public.reviews (user_id);

drop trigger if exists trg_reviews_updated_at on public.reviews;
create trigger trg_reviews_updated_at
  before update on public.reviews
  for each row execute function public.set_updated_at();

-- =============================================================================
-- 5. USER_LISTS (Watchlist & Watched)
-- =============================================================================
create table if not exists public.user_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  anime_id integer not null check (anime_id > 0),
  list_type text not null check (list_type in ('watchlist', 'watched')),
  created_at timestamptz not null default now(),
  constraint user_lists_user_anime_unique unique (user_id, anime_id)
);

create index if not exists idx_user_lists_user_type on public.user_lists (user_id, list_type, created_at desc);

-- =============================================================================
-- 6. DATABASE-BACKED VERDICT AGGREGATION
-- =============================================================================
create or replace view public.anime_verdict_stats
with (security_invoker = true) as
select
  anime_id,
  count(*)::integer as total_votes,
  count(*) filter (where verdict = 'PERFECTION')::integer as perfection_count,
  count(*) filter (where verdict = 'GO_FOR_IT')::integer as go_for_it_count,
  count(*) filter (where verdict = 'TIME_PASS')::integer as time_pass_count,
  count(*) filter (where verdict = 'SKIP')::integer as skip_count,
  round((count(*) filter (where verdict = 'PERFECTION')::numeric / nullif(count(*), 0)) * 100, 1) as perfection_pct,
  round((count(*) filter (where verdict = 'GO_FOR_IT')::numeric / nullif(count(*), 0)) * 100, 1) as go_for_it_pct,
  round((count(*) filter (where verdict = 'TIME_PASS')::numeric / nullif(count(*), 0)) * 100, 1) as time_pass_pct,
  round((count(*) filter (where verdict = 'SKIP')::numeric / nullif(count(*), 0)) * 100, 1) as skip_pct
from public.anime_votes
group by anime_id;

-- RPC for fetching verdict stats for a specific anime (returns zeros when empty)
create or replace function public.get_anime_verdict_stats(p_anime_id integer)
returns table (
  anime_id integer,
  total_votes integer,
  perfection_count integer,
  go_for_it_count integer,
  time_pass_count integer,
  skip_count integer,
  perfection_pct numeric,
  go_for_it_pct numeric,
  time_pass_pct numeric,
  skip_pct numeric
)
language sql
stable
as $$
  select
    p_anime_id as anime_id,
    coalesce(s.total_votes, 0)::integer,
    coalesce(s.perfection_count, 0)::integer,
    coalesce(s.go_for_it_count, 0)::integer,
    coalesce(s.time_pass_count, 0)::integer,
    coalesce(s.skip_count, 0)::integer,
    coalesce(s.perfection_pct, 0)::numeric,
    coalesce(s.go_for_it_pct, 0)::numeric,
    coalesce(s.time_pass_pct, 0)::numeric,
    coalesce(s.skip_pct, 0)::numeric
  from (select 1) _
  left join public.anime_verdict_stats s on s.anime_id = p_anime_id;
$$;

-- RPC for batch verdict stats (for Browse / Trending cards)
create or replace function public.get_batch_verdict_stats(p_anime_ids integer[])
returns table (
  anime_id integer,
  total_votes integer,
  perfection_count integer,
  go_for_it_count integer,
  time_pass_count integer,
  skip_count integer,
  perfection_pct numeric,
  go_for_it_pct numeric,
  time_pass_pct numeric,
  skip_pct numeric
)
language sql
stable
as $$
  select
    s.anime_id,
    s.total_votes,
    s.perfection_count,
    s.go_for_it_count,
    s.time_pass_count,
    s.skip_count,
    s.perfection_pct,
    s.go_for_it_pct,
    s.time_pass_pct,
    s.skip_pct
  from public.anime_verdict_stats s
  where s.anime_id = any(p_anime_ids);
$$;

-- RPC for Top Perfection ranking (actual database votes only)
create or replace function public.get_top_perfection_anime(p_limit integer default 12)
returns table (
  anime_id integer,
  total_votes integer,
  perfection_count integer,
  go_for_it_count integer,
  time_pass_count integer,
  skip_count integer,
  perfection_pct numeric,
  go_for_it_pct numeric,
  time_pass_pct numeric,
  skip_pct numeric
)
language sql
stable
as $$
  select
    s.anime_id,
    s.total_votes,
    s.perfection_count,
    s.go_for_it_count,
    s.time_pass_count,
    s.skip_count,
    s.perfection_pct,
    s.go_for_it_pct,
    s.time_pass_pct,
    s.skip_pct
  from public.anime_verdict_stats s
  where s.total_votes > 0
  order by s.perfection_pct desc, s.total_votes desc, s.anime_id asc
  limit least(greatest(p_limit, 1), 50);
$$;

-- =============================================================================
-- 7. ROW LEVEL SECURITY (RLS)
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.anime_votes enable row level security;
alter table public.reviews enable row level security;
alter table public.user_lists enable row level security;

-- PROFILES policies
create policy "Profiles are publicly readable"
  on public.profiles for select
  using (true);

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ANIME_VOTES policies
create policy "Anime votes are publicly readable"
  on public.anime_votes for select
  using (true);

create policy "Authenticated users can insert their own votes"
  on public.anime_votes for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update their own votes"
  on public.anime_votes for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own votes"
  on public.anime_votes for delete
  to authenticated
  using (auth.uid() = user_id);

-- REVIEWS policies
create policy "Public can read non-spoiler reviews or own reviews"
  on public.reviews for select
  using (is_spoiler = false or auth.uid() = user_id);

create policy "Authenticated users can read all reviews including spoilers"
  on public.reviews for select
  to authenticated
  using (true);

create policy "Authenticated users can insert their own reviews"
  on public.reviews for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update their own reviews"
  on public.reviews for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own reviews"
  on public.reviews for delete
  to authenticated
  using (auth.uid() = user_id);

-- USER_LISTS policies
create policy "Users can view only their own list"
  on public.user_lists for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert into only their own list"
  on public.user_lists for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update only their own list"
  on public.user_lists for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete from only their own list"
  on public.user_lists for delete
  to authenticated
  using (auth.uid() = user_id);

-- Grant RPC execution permissions
grant select on public.anime_verdict_stats to anon, authenticated;
grant execute on function public.get_anime_verdict_stats(integer) to anon, authenticated;
grant execute on function public.get_batch_verdict_stats(integer[]) to anon, authenticated;
grant execute on function public.get_top_perfection_anime(integer) to anon, authenticated;
