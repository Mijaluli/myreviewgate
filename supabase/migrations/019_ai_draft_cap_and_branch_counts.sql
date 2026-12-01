-- One row per AI reply draft, for the daily cap per store. Server-only: RLS on, no policies.
create table if not exists public.ai_drafts (
  id bigserial primary key,
  store_id uuid not null references public.stores(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists ai_drafts_store_created on public.ai_drafts (store_id, created_at);
alter table public.ai_drafts enable row level security;

-- Private and Google review counts for every branch of a store, in one query.
create or replace function public.branch_review_counts(p_store_id uuid)
returns table (location_id uuid, private_count bigint, google_count bigint) as $$
  select l.id, coalesce(f.n, 0), coalesce(g.n, 0)
  from public.locations l
  left join (select location_id, count(*) n from public.feedback
             where store_id = p_store_id group by location_id) f on f.location_id = l.id
  left join (select location_id, count(*) n from public.google_reviews
             where store_id = p_store_id group by location_id) g on g.location_id = l.id
  where l.store_id = p_store_id;
$$ language sql stable security definer set search_path = public;
revoke execute on function public.branch_review_counts(uuid) from public, anon, authenticated;
grant execute on function public.branch_review_counts(uuid) to service_role;
