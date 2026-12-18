-- First-week metrics (read-only; run in the SQL editor or with execute_sql).
-- People whose first day is in [:from, :to] — change the two dates below. Living people are read
-- from their data (public.onboarding_facts), people already deleted (guests after 7 days) from
-- public.onboarding_archive. Service and seed accounts are left out.
--
--   time to first check-in  median seconds from the first screen (or sign-up) to the first check-in
--   checked in              share with any check-in at all
--   D1, D7                  share with a check-in on day 1 / day 7 (day 0 = the first day)
--   3 of 7                  share with check-ins on 3+ different days among days 0–6 (the main one)
--   guest → account         share of guests (start, demo) who saved their progress within 7 days
-- D1 counts people at least 1 day in; D7, 3 of 7 and guest → account people at least 7 days in.

with params as (select date '2026-12-20' as from_day, current_date as to_day),
people as (
  select f.*
  from public.profiles pr
  join auth.users u on u.id = pr.id
  cross join lateral public.onboarding_facts(pr.id) f
  where coalesce(u.email, '') not like '%@daylab.dev'
    and coalesce(u.email, '') not like '%@streakly.dev'
    and coalesce(u.email, '') not like '%@seed.%'
  union all
  select a.entry, a.cohort_day, a.seconds_to_first, a.active_days, a.converted_after_days
  from public.onboarding_archive a
),
cohort as (
  select p.*, (select to_day from params) - p.cohort_day as days_in
  from people p, params
  where p.cohort_day between params.from_day and params.to_day
)
select
  coalesce(entry, 'all') as entry,
  count(*) as people,
  percentile_cont(0.5) within group (order by seconds_to_first) filter (where seconds_to_first is not null) as median_seconds_to_first,
  round(avg((cardinality(active_days) > 0)::int), 3) as checked_in,
  round(avg((1 = any (active_days))::int) filter (where days_in >= 1), 3) as d1,
  round(avg((7 = any (active_days))::int) filter (where days_in >= 7), 3) as d7,
  round(avg(((select count(*) from unnest(active_days) d where d between 0 and 6) >= 3)::int) filter (where days_in >= 7), 3) as three_of_seven,
  round(avg(coalesce(converted_after_days <= 7, false)::int) filter (where entry in ('start', 'demo') and days_in >= 7), 3) as guest_to_account,
  count(*) filter (where days_in >= 7) as people_7_days_in
from cohort
group by rollup (entry)
order by entry nulls last;
