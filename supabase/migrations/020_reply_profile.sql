-- What the AI may use when drafting replies: filled from Google and the company's website, approved by the owner.
alter table public.stores add column if not exists reply_profile jsonb;
alter table public.stores add column if not exists reply_profile_approved_at timestamptz;
-- Branch phone for replies; filled from Google, the owner can change it.
alter table public.locations add column if not exists phone text;
