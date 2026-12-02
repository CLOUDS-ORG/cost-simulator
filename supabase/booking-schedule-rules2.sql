-- Day-off rules per person, and a lock on a person's days off.
-- Run once in the Supabase SQL editor (after booking-schedule-staff.sql). Safe to run again.
--
-- * rule 'friday' (off every Friday) is new next to '5+1', 'sunday' and 'none'.
-- * Jody and Hans: off every Sunday (church). Topan: off every Friday.
-- * guide_staff.locked: only the owner (role GOD) may set or take away a DO / DO REQ of a locked person. Topan is locked.
--   Automatic changes (booking -> G/S/T, leave -> CT) are not blocked.
-- * 2027 of these three people is filled again by their rule (it replaces the 5+1 cells that were filled before; nothing from 2026 is touched).

alter table public.guide_staff add column if not exists locked boolean not null default false;

update public.guide_staff set rule = 'sunday' where name in ('Jody', 'Hans');
update public.guide_staff set rule = 'friday', locked = true where name = 'Topan';

create or replace function public.is_god() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'GOD' and status = 'Approved');
$$;

-- Only the owner locks or unlocks a person.
create or replace function public.guard_staff_lock() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.locked is distinct from old.locked and auth.uid() is not null and not public.is_god() then
    raise exception 'Only the owner can lock or unlock a schedule.';
  end if;
  return new;
end;
$$;
drop trigger if exists guide_staff_guard_lock on public.guide_staff;
create trigger guide_staff_guard_lock before update on public.guide_staff
  for each row execute function public.guard_staff_lock();

-- Days off of a locked person can only be changed by the owner (a direct edit; changes made by other triggers pass).
create or replace function public.guard_locked_roster() returns trigger
language plpgsql security definer set search_path = public as $$
declare who text; lk boolean;
begin
  if pg_trigger_depth() > 1 or auth.uid() is null or public.is_god() then
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  who := case when tg_op = 'DELETE' then old.guide else new.guide end;
  select locked into lk from public.guide_staff where name = who;
  if coalesce(lk, false)
     and ((tg_op <> 'DELETE' and new.code in ('DO', 'DO REQ')) or (tg_op <> 'INSERT' and old.code in ('DO', 'DO REQ'))) then
    raise exception 'The days off of % can only be changed by the owner.', who;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
drop trigger if exists guide_roster_guard_locked on public.guide_roster;
create trigger guide_roster_guard_locked before insert or update or delete on public.guide_roster
  for each row execute function public.guard_locked_roster();

-- 2027 by the rule: DO on the person's off day, M (office) on the other days, national holidays left empty.
delete from public.guide_roster where guide in ('Jody', 'Hans', 'Topan') and day >= '2027-01-01' and code in ('DO', 'M');

insert into public.guide_roster (guide, day, code)
select v.n, v.d::date + (t.i::int - 1), t.c
from (values
  ('Jody', '2027-01-01', ',M,DO,M,,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO'),
  ('Jody', '2027-02-01', 'M,M,M,M,M,,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO'),
  ('Jody', '2027-03-01', 'M,M,M,M,M,M,DO,,M,,,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,,M,DO,M,M,M'),
  ('Jody', '2027-04-01', 'M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M'),
  ('Jody', '2027-05-01', ',DO,M,M,M,,M,M,DO,M,M,M,M,M,M,DO,,M,M,,M,M,DO,M,M,M,M,M,M,DO,M'),
  ('Jody', '2027-06-01', ',M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M'),
  ('Jody', '2027-07-01', 'M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M'),
  ('Jody', '2027-08-01', 'DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M'),
  ('Jody', '2027-09-01', 'M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M'),
  ('Jody', '2027-10-01', 'M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO'),
  ('Jody', '2027-11-01', 'M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M'),
  ('Jody', '2027-12-01', 'M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,,DO,M,M,M,M,M'),
  ('Hans', '2027-01-01', ',M,DO,M,,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO'),
  ('Hans', '2027-02-01', 'M,M,M,M,M,,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO'),
  ('Hans', '2027-03-01', 'M,M,M,M,M,M,DO,,M,,,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,,M,DO,M,M,M'),
  ('Hans', '2027-04-01', 'M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M'),
  ('Hans', '2027-05-01', ',DO,M,M,M,,M,M,DO,M,M,M,M,M,M,DO,,M,M,,M,M,DO,M,M,M,M,M,M,DO,M'),
  ('Hans', '2027-06-01', ',M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M'),
  ('Hans', '2027-07-01', 'M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M'),
  ('Hans', '2027-08-01', 'DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M'),
  ('Hans', '2027-09-01', 'M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M'),
  ('Hans', '2027-10-01', 'M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO'),
  ('Hans', '2027-11-01', 'M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M'),
  ('Hans', '2027-12-01', 'M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,,DO,M,M,M,M,M'),
  ('Topan', '2027-01-01', 'DO,M,M,M,,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M'),
  ('Topan', '2027-02-01', 'M,M,M,M,DO,,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M'),
  ('Topan', '2027-03-01', 'M,M,M,M,DO,M,M,,M,,,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,,M,M,M'),
  ('Topan', '2027-04-01', 'M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO'),
  ('Topan', '2027-05-01', ',M,M,M,M,,DO,M,M,M,M,M,M,DO,M,M,,M,M,,DO,M,M,M,M,M,M,DO,M,M,M'),
  ('Topan', '2027-06-01', ',M,M,DO,M,,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M'),
  ('Topan', '2027-07-01', 'M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M'),
  ('Topan', '2027-08-01', 'M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,,M,,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M'),
  ('Topan', '2027-09-01', 'M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M'),
  ('Topan', '2027-10-01', 'DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M'),
  ('Topan', '2027-11-01', 'M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M'),
  ('Topan', '2027-12-01', 'M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,M,M,M,M,M,M,DO,,,M,M,M,M,DO')
) as v(n, d, s), unnest(string_to_array(v.s, ',')) with ordinality as t(c, i)
where t.c <> ''
on conflict (guide, day) do nothing;
