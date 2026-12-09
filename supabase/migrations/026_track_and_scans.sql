-- Analytics are now written only by the server (/api/track), which checks the store and branch.
drop policy if exists "Anyone can insert analytics" on public.analytics_events;

-- One atomic step, so scans at the same moment are all counted.
create or replace function public.increment_scan(p_kind text, p_id uuid)
returns void language sql security definer set search_path = public as $$
  update stores set nfc_scans = coalesce(nfc_scans, 0) + 1 where p_kind = 'store' and id = p_id;
  update locations set nfc_scans = coalesce(nfc_scans, 0) + 1 where p_kind = 'location' and id = p_id;
$$;
revoke all on function public.increment_scan(text, uuid) from public, anon, authenticated;

-- Deleting a branch must not be blocked by its reviews, analytics or manager: they just lose the branch link.
alter table public.feedback drop constraint if exists feedback_location_id_fkey,
  add constraint feedback_location_id_fkey foreign key (location_id) references public.locations(id) on delete set null;
alter table public.analytics_events drop constraint if exists analytics_events_location_id_fkey,
  add constraint analytics_events_location_id_fkey foreign key (location_id) references public.locations(id) on delete set null;
alter table public.google_reviews drop constraint if exists google_reviews_location_id_fkey,
  add constraint google_reviews_location_id_fkey foreign key (location_id) references public.locations(id) on delete set null;
alter table public.profiles drop constraint if exists profiles_location_id_fkey,
  add constraint profiles_location_id_fkey foreign key (location_id) references public.locations(id) on delete set null;
