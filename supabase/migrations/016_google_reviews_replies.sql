-- Google tables were created by hand in production; this records them and adds what replying needs. Safe to re-run.

create table if not exists google_oauth_tokens (
  store_id uuid primary key references stores(id) on delete cascade,
  access_token text,
  refresh_token text,
  expires_at timestamptz,
  google_account_id text,
  google_location_name text,
  updated_at timestamptz default now()
);

create table if not exists google_reviews (
  id uuid primary key default gen_random_uuid(),
  store_id uuid references stores(id) on delete cascade not null,
  google_review_id text not null,
  author_name text,
  author_photo text,
  rating integer,
  comment text,
  published_at timestamptz,
  synced_at timestamptz default now(),
  unique (store_id, google_review_id)
);

alter table google_reviews add column if not exists location_id uuid references locations(id);
alter table google_reviews add column if not exists google_location_name text;  -- accounts/{a}/locations/{l}
alter table google_reviews add column if not exists location_title text;
alter table google_reviews add column if not exists owner_reply text;
alter table google_reviews add column if not exists owner_reply_at timestamptz;
alter table google_reviews add column if not exists owner_reply_by uuid references auth.users(id);  -- who approved it

alter table locations add column if not exists google_location_name text;  -- links a branch to its Google location

alter table feedback add column if not exists owner_reply_by uuid references auth.users(id);
