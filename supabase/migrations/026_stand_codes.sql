-- Numbered stands: the printed link /s/<code> points at a business or a branch by id, so slugs may change.
create table if not exists public.stands (
  code text primary key check (code ~ '^[0-9]{3,6}$'),
  store_id uuid references public.stores(id) on delete set null,
  location_id uuid references public.locations(id) on delete set null,
  check (num_nonnulls(store_id, location_id) <= 1)
);

-- Only the platform admin sees or changes assignments; the public /s/<code> page reads with the service key.
alter table public.stands enable row level security;
drop policy if exists "super admin manages stands" on public.stands;
create policy "super admin manages stands"
  on public.stands for all
  using (public.get_my_role() = 'super_admin')
  with check (public.get_my_role() = 'super_admin');

-- The admin screen shows which branch each stand is on.
drop policy if exists "super admin reads locations" on public.locations;
create policy "super admin reads locations"
  on public.locations for select
  using (public.get_my_role() = 'super_admin');
