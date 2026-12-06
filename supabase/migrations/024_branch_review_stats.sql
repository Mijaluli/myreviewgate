-- Per-branch Google review stats since a date (null = all time), plus review counts for the last 6 months, one row per branch.
create or replace function public.branch_review_stats(p_store_id uuid, p_since timestamptz)
returns table (location_id uuid, review_count bigint, answered_count bigint, avg_reply_hours numeric, months jsonb) as $$
  with r as (
    select location_id, published_at, owner_reply, owner_reply_at
    from public.google_reviews
    where store_id = p_store_id and location_id is not null
      and (p_since is null or published_at >= p_since)
  ), totals as (
    select location_id, count(*) n, count(owner_reply) answered,
      round((avg(extract(epoch from owner_reply_at - published_at) / 3600)
        filter (where owner_reply_at >= published_at))::numeric, 1) reply_hours
    from r group by location_id
  ), months as (
    select location_id, jsonb_agg(jsonb_build_object('month', to_char(month, 'YYYY-MM'), 'count', n) order by month) list
    from (select location_id, date_trunc('month', published_at) as month, count(*) n
          from public.google_reviews
          where store_id = p_store_id and location_id is not null
            and published_at >= date_trunc('month', now()) - interval '5 months'
          group by 1, 2) per_month
    group by location_id
  )
  select l.id, coalesce(t.n, 0), coalesce(t.answered, 0), t.reply_hours, coalesce(m.list, '[]'::jsonb)
  from public.locations l
  left join totals t on t.location_id = l.id
  left join months m on m.location_id = l.id
  where l.store_id = p_store_id;
$$ language sql stable security definer set search_path = public;
revoke execute on function public.branch_review_stats(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.branch_review_stats(uuid, timestamptz) to service_role;
