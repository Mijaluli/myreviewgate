-- Server code reads these tables with the service key; the browser must not read tokens or other stores' reviews.
alter table public.google_oauth_tokens    enable row level security;
alter table public.instagram_oauth_tokens enable row level security;
alter table public.google_reviews         enable row level security;
alter table public.locations              enable row level security;

-- Branch managers: a real role, reading only their own branch.
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('super_admin', 'store_owner', 'customer', 'branch_manager'));

create or replace function public.get_my_location_id()
returns uuid as $$
  select location_id from public.profiles where id = auth.uid();
$$ language sql security definer stable set search_path = public;

drop policy if exists "branch manager reads own location" on public.locations;
create policy "branch manager reads own location"
  on public.locations for select
  using (id = public.get_my_location_id());

drop policy if exists "branch manager reads own feedback" on public.feedback;
create policy "branch manager reads own feedback"
  on public.feedback for select
  using (location_id = public.get_my_location_id());

drop policy if exists "branch manager reads own analytics" on public.analytics_events;
create policy "branch manager reads own analytics"
  on public.analytics_events for select
  using (location_id = public.get_my_location_id());
