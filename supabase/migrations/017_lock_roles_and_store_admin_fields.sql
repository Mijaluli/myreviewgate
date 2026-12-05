-- Only an admin (or our server with the service key) may grant roles, approve stores or change limits and billing.

-- 1. Signup: a user may ask to be a customer or a store owner, never an admin or branch manager.
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, role, full_name, phone)
  values (
    new.id,
    new.email,
    case when new.raw_user_meta_data->>'role' = 'store_owner' then 'store_owner' else 'customer' end,
    new.raw_user_meta_data->>'full_name',
    new.phone
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer set search_path = public;

-- True for the browser (anon key) unless the user is a super admin; false for the service key and the SQL editor.
create or replace function public.is_untrusted_caller()
returns boolean as $$
  select coalesce(auth.role(), '') in ('anon', 'authenticated')
     and coalesce(public.get_my_role(), '') <> 'super_admin';
$$ language sql security definer stable set search_path = public;

-- 2. Profiles: users can edit their name and phone, not their role or branch.
create or replace function public.guard_profile_privileges()
returns trigger as $$
begin
  if not public.is_untrusted_caller() then return new; end if;
  if tg_op = 'INSERT' then
    if new.role is distinct from 'customer' or new.location_id is not null then
      raise exception 'Only an admin can set role or location_id' using errcode = '42501';
    end if;
  elsif new.role is distinct from old.role or new.location_id is distinct from old.location_id then
    raise exception 'Only an admin can change role or location_id' using errcode = '42501';
  end if;
  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists guard_profile_privileges on public.profiles;
create trigger guard_profile_privileges
  before insert or update on public.profiles
  for each row execute procedure public.guard_profile_privileges();

-- 3. Stores: owners edit their own details; approval, limits, billing and synced stats are admin/server only.
create or replace function public.guard_store_admin_fields()
returns trigger as $$
declare
  col text;
begin
  if not public.is_untrusted_caller() then return new; end if;
  if tg_op = 'INSERT' then
    raise exception 'Stores are created through registration' using errcode = '42501';
  end if;
  foreach col in array array[
    'user_id', 'status', 'blocked_reason', 'type', 'max_locations', 'location_slug_prefix',
    'billing_price_monthly', 'billing_cycle', 'billing_status', 'next_billing_date', 'billing_notes',
    'google_rating', 'google_review_count', 'instagram_followers', 'instagram_media_count'
  ] loop
    if to_jsonb(new)->col is distinct from to_jsonb(old)->col then
      raise exception 'Only an admin can change %', col using errcode = '42501';
    end if;
  end loop;
  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists guard_store_admin_fields on public.stores;
create trigger guard_store_admin_fields
  before insert or update on public.stores
  for each row execute procedure public.guard_store_admin_fields();
