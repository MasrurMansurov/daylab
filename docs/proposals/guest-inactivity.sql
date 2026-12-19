-- PROPOSAL, not a migration: not applied anywhere. Delete a guest after 7 days WITHOUT ACTIVITY
-- instead of 7 days after creation (today's cron "cleanup-stale-guests", 03:45 UTC daily:
-- `delete from auth.users where is_anonymous and created_at < now() - interval '7 days'`).
--
-- Activity = what the guest did, not what was done for them:
--   - a real check-in or undo (checkin_events, source app / notification / steps — not the demo's
--     "seed" samples or imports),
--   - a habit created.
-- Opening the app without doing anything doesn't count (nothing records a visit today, and a
-- guest who only looks would otherwise live forever).
-- A hard limit stays: 60 days after creation a guest goes whatever they do — an anonymous account
-- isn't a place to keep data for months; by then the offer to save it has been shown many times.
--
-- To ship: as a migration (cron.alter_job + the index), together with the app change that names
-- the new date (src/lib/journey.ts guestDeletesOn from the last activity, src/lib/data.ts
-- getGuestJourney), and the texts in the dictionaries (demo.quiet, demo.offer).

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
