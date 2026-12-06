-- The AI reply waiting on each review, written at sync or when the owner opens it.
alter table public.google_reviews
  add column if not exists ai_draft text,
  add column if not exists ai_draft_at timestamptz;
