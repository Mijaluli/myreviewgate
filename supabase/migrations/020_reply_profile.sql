-- What the AI may use when drafting replies, written by the owner.
alter table public.stores add column if not exists reply_profile jsonb;
-- Branch phone for replies; filled from Google, the owner can change it.
alter table public.locations add column if not exists phone text;
