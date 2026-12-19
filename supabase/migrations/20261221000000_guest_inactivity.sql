-- Guests are deleted after 7 days WITHOUT ACTIVITY, and at the latest 60 days after they were
-- created — instead of 7 days after creation whatever they did (cron "cleanup-stale-guests",
-- 03:45 UTC daily, from 20261127000000_guest_demo.sql).
--
-- Activity = what the guest did, not what was done for them:
--   - a check-in or an undo (checkin_events, source app / notification / steps — not the demo's
--     "seed" samples or imports),
--   - a habit created.
-- Opening the app without doing anything doesn't count (nothing records a visit, and a guest who
-- only looks would otherwise stay forever). An anonymous account isn't a place to keep data for
-- months: 60 days after the start it goes whatever happens, by then "save your progress" has been
-- offered many times. The app names the same day (src/lib/journey.ts guestDeletion).

-- the last check-in of one person, fast
create index if not exists checkin_events_user_created on public.checkin_events (user_id, created_at desc);

-- the last time a guest did something (null for someone else)
create or replace function public.guest_last_activity(p_user uuid)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select greatest(
    u.created_at,
    (select max(c.created_at) from public.checkin_events c
      where c.user_id = u.id and c.source in ('app', 'notification', 'steps')),
    (select max(h.created_at) from public.habits h where h.user_id = u.id)
  )
  from auth.users u
  where u.id = p_user and u.is_anonymous
$$;
revoke all on function public.guest_last_activity(uuid) from public, anon, authenticated;

select cron.alter_job(
  (select jobid from cron.job where jobname = 'cleanup-stale-guests'),
  command := $$
    delete from auth.users u
    where u.is_anonymous
      and (u.created_at < now() - interval '60 days'
           or public.guest_last_activity(u.id) < now() - interval '7 days')
  $$
);
