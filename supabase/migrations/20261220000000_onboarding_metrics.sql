-- First-week metrics without an analytics service (supabase/queries/onboarding-metrics.sql):
-- time to the first check-in, D1, D7, check-ins on 3+ different days in the first 7, guest →
-- account.
--
-- Guests are deleted after 7 days (cron "cleanup-stale-guests"), and with them everything they
-- did, so a guest who left can't be counted afterwards. Just before a profile goes, its
-- first-week facts are kept in onboarding_archive: no user id, no email, no habit names — the way
-- in, the first day, seconds to the first check-in, which days had check-ins, whether it became
-- an account.

-- 1. The first habit from /start (src/app/actions/start.ts): props = starter, cue, guest, ms on
--    the first screen.
alter table public.events drop constraint events_name_check;
alter table public.events add constraint events_name_check check (name in (
  'share_opened', 'share_done', 'invite_link_copied', 'invite_opened', 'invite_accepted',
  'wrapped_viewed', 'wrapped_shared', 'demo_started', 'demo_converted',
  'open_challenge_joined', 'fresh_start_shown', 'fresh_start_acted',
  'experiment_joined', 'experiment_revealed', 'experiment_decided',
  'onboarding_started'));

-- 2. One person's first-week facts. Real check-ins only: the demo's sample days (source "seed")
--    and imports don't count; a day counts if its last word for a habit wasn't "undo".
create function public.onboarding_facts(p_user uuid)
returns table (
  entry text,                    -- 'start' (/start), 'demo' (the sample demo), 'signup'
  cohort_day date,               -- the first day, in the person's time zone
  seconds_to_first int,          -- first screen (or sign-up) → first check-in; null: none yet
  active_days smallint[],        -- days with check-ins, counted from cohort_day = 0 (up to 30)
  converted_after_days smallint  -- guest → account, days after the start; null: not (yet)
)
language sql
stable
set search_path = ''
as $$
  with p as (
    select pr.id, pr.created_at,
      coalesce((select r.timezone from public.reminder_settings r where r.user_id = pr.id), 'UTC') as tz
    from public.profiles pr where pr.id = p_user
  ),
  ev as (
    select
      (select e.props from public.events e where e.user_id = p_user and e.name = 'onboarding_started' order by e.id limit 1) as start_props,
      exists (select 1 from public.events e where e.user_id = p_user and e.name = 'demo_started') as demo,
      (select min(e.created_at) from public.events e where e.user_id = p_user and e.name = 'demo_converted') as converted_at
  ),
  last_word as (
    select distinct on (c.habit_id, c.day) c.day, c.kind, c.created_at
    from public.checkin_events c
    where c.user_id = p_user and c.source in ('app', 'notification', 'steps')
    order by c.habit_id, c.day, c.id desc
  ),
  first_check as (
    select min(c.created_at) as at from public.checkin_events c
    where c.user_id = p_user and c.source in ('app', 'notification', 'steps') and c.kind in ('done', 'mini')
  )
  select
    case when ev.demo then 'demo' when ev.start_props is not null then 'start' else 'signup' end,
    (p.created_at at time zone p.tz)::date,
    case when fc.at is null then null
      else (extract(epoch from fc.at - p.created_at) + coalesce((ev.start_props ->> 'ms')::numeric, 0) / 1000)::int end,
    coalesce(array(
      select distinct (lw.day - (p.created_at at time zone p.tz)::date)::smallint
      from last_word lw
      where lw.kind <> 'undo' and lw.day - (p.created_at at time zone p.tz)::date between 0 and 30
      order by 1), '{}'),
    case when ev.converted_at is null then null else ((ev.converted_at at time zone p.tz)::date - (p.created_at at time zone p.tz)::date)::smallint end
  from p, ev, first_check fc
$$;

-- 3. What's left of a person after they're gone: the facts above, nothing that identifies them.
create table public.onboarding_archive (
  id                   bigint generated always as identity primary key,
  entry                text not null check (entry in ('start', 'demo', 'signup')),
  cohort_day           date not null,
  seconds_to_first     int,
  active_days          smallint[] not null default '{}',
  converted_after_days smallint,
  archived_on          date not null default current_date
);
alter table public.onboarding_archive enable row level security;
-- no policies and no grants: only the database itself (the trigger) and the dashboard read it
revoke all on public.onboarding_archive from public, anon, authenticated;
create index onboarding_archive_cohort_day on public.onboarding_archive (cohort_day);

create function public.archive_onboarding_facts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- the first month only: older accounts have nothing left to tell the first week
  if old.created_at > now() - interval '31 days' then
    insert into public.onboarding_archive (entry, cohort_day, seconds_to_first, active_days, converted_after_days)
    select f.entry, f.cohort_day, f.seconds_to_first, f.active_days, f.converted_after_days
    from public.onboarding_facts(old.id) f;
  end if;
  return old;
end;
$$;

-- before the row goes, while its check-ins and events are still there (they cascade from it)
create trigger profiles_archive_onboarding
  before delete on public.profiles
  for each row execute function public.archive_onboarding_facts();

revoke all on function public.onboarding_facts(uuid) from public, anon, authenticated;
revoke all on function public.archive_onboarding_facts() from public, anon, authenticated;
