-- The product's name, out of the database too: the setting that tells the check-in log
-- where a check-in came from moves to "daylab.source", and the demo account is found by its
-- username, so its email can change without the nightly demo check-in losing it.
--
-- All four functions in one migration: three set the setting, the trigger reads it, and a
-- check-in logged between two of them would get the wrong source. Bodies are unchanged
-- otherwise; create or replace keeps their grants.
--
-- Touches the push check-in (checkin_from_notification): apply to production only after the
-- January pilot freeze (2 February 2027).


CREATE OR REPLACE FUNCTION public.log_checkin_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  src text := coalesce(nullif(current_setting('daylab.source', true), ''), 'app');
begin
  if src not in ('app', 'notification', 'steps', 'seed', 'backfill') then src := 'app'; end if;
  -- only demo seeding writes check-ins with a created_at in the past
  if tg_op = 'INSERT' and src = 'app' and new.created_at < now() - interval '1 hour' then src := 'seed'; end if;
  if tg_op = 'INSERT' then
    insert into public.checkin_events (user_id, habit_id, day, kind, source)
    values (new.user_id, new.habit_id, new.log_date, case when new.is_mini then 'mini' else 'done' end, src);
  elsif tg_op = 'UPDATE' then
    if new.is_mini is distinct from old.is_mini then
      insert into public.checkin_events (user_id, habit_id, day, kind, source)
      values (new.user_id, new.habit_id, new.log_date, case when new.is_mini then 'mini' else 'done' end, src);
    end if;
  else
    -- a cascade (habit / account / guest deleted): the habit is gone, nothing to log
    if exists (select 1 from public.habits h where h.id = old.habit_id) then
      insert into public.checkin_events (user_id, habit_id, day, kind, source)
      values (old.user_id, old.habit_id, old.log_date, 'undo', src);
    end if;
  end if;
  return null;
end;
$function$;

CREATE OR REPLACE FUNCTION public.toggle_habit_step(p_step uuid, p_date date, p_done boolean)
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  h uuid;
  total int;
  done int;
begin
  perform set_config('daylab.source', 'steps', true);
  select habit_id into h from public.habit_steps where id = p_step;
  if h is null then
    raise exception 'step not found' using errcode = 'P0002';
  end if;
  if p_date > current_date + 1 or p_date < current_date - 8 then
    raise exception 'check-in date out of range' using errcode = '22008';
  end if;

  if p_done then
    insert into public.habit_step_logs (step_id, habit_id, log_date) values (p_step, h, p_date)
    on conflict do nothing;
  else
    delete from public.habit_step_logs where step_id = p_step and log_date = p_date;
  end if;

  select count(*) into total from public.habit_steps where habit_id = h;
  select count(*) into done from public.habit_step_logs where habit_id = h and log_date = p_date;

  if done = 0 then
    delete from public.habit_logs where habit_id = h and log_date = p_date;
    return 'none';
  elsif done >= total then
    insert into public.habit_logs (habit_id, log_date, is_mini) values (h, p_date, false)
    on conflict (habit_id, log_date) do update set is_mini = false;
    return 'full';
  else
    insert into public.habit_logs (habit_id, log_date, is_mini) values (h, p_date, true)
    on conflict (habit_id, log_date) do update set is_mini = true;
    return 'mini';
  end if;
end;
$function$;

CREATE OR REPLACE FUNCTION public.checkin_from_notification(p_habit uuid, p_day date)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  added int;
begin
  perform set_config('daylab.source', 'notification', true);
  insert into public.habit_logs (habit_id, log_date) values (p_habit, p_day)
  on conflict (habit_id, log_date) do nothing;
  get diagnostics added = row_count;
  return added > 0;
end;
$function$;

CREATE OR REPLACE FUNCTION public.demo_check_in(p_day date)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  demo uuid := (select id from public.profiles where username = 'demo');
  h record;
  roll int;
  done boolean;
  missed_before boolean;
  this_week int;
  added int := 0;
begin
  if demo is null then
    return 0;
  end if;
  perform set_config('daylab.source', 'seed', true);

  for h in
    select id, target_per_week from public.habits
    where user_id = demo and archived_at is null and graduated_at is null and created_at::date <= p_day
  loop
    roll := abs(hashtext(h.id::text || p_day::text)) % 100;
    if h.target_per_week >= 7 then
      missed_before := not exists (select 1 from public.habit_logs where habit_id = h.id and log_date = p_day - 1);
      done := roll < 85 or missed_before; -- never miss twice
    else
      this_week := (select count(*) from public.habit_logs
                    where habit_id = h.id and log_date between p_day - (extract(isodow from p_day)::int - 1) and p_day - 1);
      done := this_week < h.target_per_week
              and ((extract(isodow from p_day) in (1, 3, 5) and roll < 90) or extract(isodow from p_day) = 6);
    end if;
    if done and not exists (select 1 from public.habit_logs where habit_id = h.id and log_date = p_day) then
      insert into public.habit_logs (habit_id, user_id, log_date) values (h.id, demo, p_day);
      added := added + 1;
    end if;
  end loop;

  insert into public.daily_moods (user_id, day, mood, energy)
  values (demo, p_day, 3 + abs(hashtext('mood' || p_day::text)) % 3, 2 + abs(hashtext('energy' || p_day::text)) % 4)
  on conflict (user_id, day) do nothing;

  return added;
end;
$function$;
