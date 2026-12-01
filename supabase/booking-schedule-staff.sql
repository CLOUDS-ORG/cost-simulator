-- Schedule for ALL staff (not only guides), schedule rules, national holidays and PH requests.
-- Run once in the Supabase SQL editor (after booking-guides.sql, booking-guide-sync.sql and booking-leave.sql). Safe to run again.
--
-- * guide_staff gets a department (Guide / Reservation / Sales & Marketing) and a rule:
--     '5+1'    five working days, then one DO (guides and reservation)
--     'sunday' off on Sundays only (sales & marketing)
--     'none'   no rule
-- * public_holidays: Indonesian national holidays (libur nasional) and cuti bersama (SKB 3 Menteri).
-- * PH: every person may take as many PH days in a month as there are national holidays in that month (it does not carry over to
--   the next month). A PH day has to be requested (ph_requests) and approved by a manager (GOD, Operations & Finance, Admin Manager).
--   Approved PH is written as "PH" in the schedule; only managers can type "PH" into the schedule directly.

alter table public.guide_staff add column if not exists department text not null default 'Guide';
alter table public.guide_staff add column if not exists rule text not null default '5+1';

insert into public.guide_staff (name, sort_order, department, rule) values
  ('Romy', 8, 'Reservation', '5+1'),
  ('Indri', 9, 'Reservation', '5+1'),
  ('Gek Mega', 10, 'Reservation', '5+1'),
  ('Guswin', 11, 'Sales & Marketing', 'sunday'),
  ('Adinda', 12, 'Sales & Marketing', 'sunday'),
  ('Bu Cok', 13, 'Sales & Marketing', 'sunday')
on conflict (name) do nothing;

-- Booking -> guide schedule: only real guides are matched to a booking's Guide field.
create or replace function public.sync_guide_roster() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  tok text; g text; n integer; new_code text; cur text;
begin
  begin
    if new.status = 'Cancelled' or btrim(coalesce(new.guide, '')) = '' then return new; end if;
    if tg_op = 'UPDATE'
       and old.guide is not distinct from new.guide
       and old.activity_date is not distinct from new.activity_date
       and old.status is not distinct from new.status then
      return new;
    end if;
    new_code := public.guide_code_for_booking(new);
    for tok in select lower(btrim(x)) from regexp_split_to_table(new.guide, '\s*(,|;|&|/|\n|\sand\s)\s*', 'i') as x loop
      continue when tok = '';
      g := null;
      select name into g from public.guide_staff where lower(name) = tok and department = 'Guide';
      if g is null then
        select count(*), min(name) into n, g from public.guide_staff
          where department = 'Guide'
            and (tok = any (string_to_array(lower(name), ' ')) or lower(name) = any (string_to_array(tok, ' ')));
        if n <> 1 then g := null; end if;
      end if;
      continue when g is null;
      select r.code into cur from public.guide_roster r where r.guide = g and r.day = new.activity_date;
      if cur is null
         or (cur in ('M', 'S', 'T', 'G')
             and (case new_code when 'G' then 3 when 'T' then 2 else 1 end) > (case cur when 'G' then 3 when 'T' then 2 when 'S' then 1 else 0 end)) then
        insert into public.guide_roster (guide, day, code, updated_by, updated_at)
        values (g, new.activity_date, new_code, auth.uid(), now())
        on conflict (guide, day) do update set code = excluded.code, updated_by = excluded.updated_by, updated_at = excluded.updated_at;
      end if;
    end loop;
  exception when others then
    null;
  end;
  return new;
end;
$$;

-- Cuti -> schedule: now for every person that has a row in the schedule (not only guides).
create or replace function public.sync_leave_roster() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  g text;
  d date;
begin
  begin
    if tg_op in ('UPDATE', 'DELETE') and old.kind = 'Cuti' and old.status <> 'Rejected' then
      g := public.leave_guide_name(old.employee);
      if g is not null then
        delete from public.guide_roster r
        where r.guide = g and r.code = 'CT'
          and r.day between old.start_date and old.end_date
          and not exists (
            select 1 from public.leave_requests o
            where o.employee = old.employee and o.kind = 'Cuti' and o.status <> 'Rejected'
              and o.id <> old.id and r.day between o.start_date and o.end_date
          );
      end if;
    end if;
    if tg_op in ('INSERT', 'UPDATE') and new.kind = 'Cuti' and new.status <> 'Rejected' then
      g := public.leave_guide_name(new.employee);
      if g is not null then
        for d in select generate_series(new.start_date, new.end_date, interval '1 day')::date loop
          insert into public.guide_roster (guide, day, code, updated_by, updated_at)
          values (g, d, 'CT', auth.uid(), now())
          on conflict (guide, day) do update set code = 'CT', updated_by = auth.uid(), updated_at = now();
        end loop;
      end if;
    end if;
  exception when others then
    null;
  end;
  return null;
end;
$$;

-- National holidays
create table if not exists public.public_holidays (
  day date primary key,
  name text not null,
  kind text not null default 'National' check (kind in ('National', 'Cuti Bersama'))
);
alter table public.public_holidays enable row level security;
drop policy if exists public_holidays_read on public.public_holidays;
create policy public_holidays_read on public.public_holidays for select to authenticated using (true);
drop policy if exists public_holidays_write on public.public_holidays;
create policy public_holidays_write on public.public_holidays for all to authenticated
  using (public.is_leave_manager()) with check (public.is_leave_manager());

insert into public.public_holidays (day, name, kind) values
  ('2026-01-01', 'Tahun Baru 2026 Masehi', 'National'),
  ('2026-01-16', 'Isra Mikraj Nabi Muhammad saw.', 'National'),
  ('2026-02-16', 'Cuti Bersama Tahun Baru Imlek', 'Cuti Bersama'),
  ('2026-02-17', 'Tahun Baru Imlek 2577 Kongzili', 'National'),
  ('2026-03-18', 'Cuti Bersama Hari Suci Nyepi', 'Cuti Bersama'),
  ('2026-03-19', 'Hari Suci Nyepi (Tahun Baru Saka 1948)', 'National'),
  ('2026-03-20', 'Cuti Bersama Idulfitri 1447 H', 'Cuti Bersama'),
  ('2026-03-21', 'Idulfitri 1447 H', 'National'),
  ('2026-03-22', 'Idulfitri 1447 H', 'National'),
  ('2026-03-23', 'Cuti Bersama Idulfitri 1447 H', 'Cuti Bersama'),
  ('2026-03-24', 'Cuti Bersama Idulfitri 1447 H', 'Cuti Bersama'),
  ('2026-04-03', 'Wafat Yesus Kristus', 'National'),
  ('2026-04-05', 'Hari Kebangkitan Yesus Kristus (Paskah)', 'National'),
  ('2026-05-01', 'Hari Buruh Internasional', 'National'),
  ('2026-05-14', 'Kenaikan Yesus Kristus', 'National'),
  ('2026-05-15', 'Cuti Bersama Kenaikan Yesus Kristus', 'Cuti Bersama'),
  ('2026-05-27', 'Iduladha 1447 H', 'National'),
  ('2026-05-28', 'Cuti Bersama Iduladha 1447 H', 'Cuti Bersama'),
  ('2026-05-31', 'Hari Raya Waisak 2570 BE', 'National'),
  ('2026-06-01', 'Hari Lahir Pancasila', 'National'),
  ('2026-06-16', '1 Muharam Tahun Baru Islam 1448 H', 'National'),
  ('2026-08-17', 'Proklamasi Kemerdekaan', 'National'),
  ('2026-08-25', 'Maulid Nabi Muhammad saw.', 'National'),
  ('2026-12-24', 'Cuti Bersama Natal', 'Cuti Bersama'),
  ('2026-12-25', 'Kelahiran Yesus Kristus (Natal)', 'National'),
  ('2027-01-01', 'Tahun Baru 2027 Masehi', 'National'),
  ('2027-01-05', 'Isra Mikraj Nabi Muhammad saw.', 'National'),
  ('2027-02-05', 'Cuti Bersama Tahun Baru Imlek', 'Cuti Bersama'),
  ('2027-02-06', 'Tahun Baru Imlek 2578 Kongzili', 'National'),
  ('2027-03-08', 'Hari Suci Nyepi (Tahun Baru Saka 1949)', 'National'),
  ('2027-03-09', 'Cuti Bersama Idulfitri 1448 H', 'Cuti Bersama'),
  ('2027-03-10', 'Idulfitri 1448 H', 'National'),
  ('2027-03-11', 'Idulfitri 1448 H', 'National'),
  ('2027-03-12', 'Cuti Bersama Idulfitri 1448 H', 'Cuti Bersama'),
  ('2027-03-15', 'Cuti Bersama Idulfitri 1448 H', 'Cuti Bersama'),
  ('2027-03-25', 'Cuti Bersama Wafat Yesus Kristus', 'Cuti Bersama'),
  ('2027-03-26', 'Wafat Yesus Kristus', 'National'),
  ('2027-03-28', 'Hari Kebangkitan Yesus Kristus (Paskah)', 'National'),
  ('2027-05-01', 'Hari Buruh Internasional', 'National'),
  ('2027-05-06', 'Kenaikan Yesus Kristus', 'National'),
  ('2027-05-17', 'Iduladha 1448 H', 'National'),
  ('2027-05-18', 'Cuti Bersama Iduladha 1448 H', 'Cuti Bersama'),
  ('2027-05-19', 'Cuti Bersama Waisak 2571 BE', 'Cuti Bersama'),
  ('2027-05-20', 'Hari Raya Waisak 2571 BE', 'National'),
  ('2027-06-01', 'Hari Lahir Pancasila', 'National'),
  ('2027-06-06', '1 Muharam Tahun Baru Islam 1449 H', 'National'),
  ('2027-08-15', 'Maulid Nabi Muhammad saw.', 'National'),
  ('2027-08-17', 'Proklamasi Kemerdekaan', 'National'),
  ('2027-12-24', 'Cuti Bersama Natal', 'Cuti Bersama'),
  ('2027-12-25', 'Kelahiran Yesus Kristus (Natal)', 'National'),
  ('2027-12-26', 'Isra Mikraj Nabi Muhammad saw.', 'National')
on conflict (day) do nothing;

-- PH requests
create table if not exists public.ph_requests (
  id uuid primary key default gen_random_uuid(),
  employee text not null references public.leave_employees(name) on update cascade on delete cascade,
  day date not null,
  note text,
  status text not null default 'Pending' check (status in ('Pending', 'Approved', 'Rejected')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  unique (employee, day)
);
alter table public.ph_requests enable row level security;
drop policy if exists ph_requests_select on public.ph_requests;
create policy ph_requests_select on public.ph_requests for select
  using (public.is_leave_manager() or public.leave_is_mine(employee));
drop policy if exists ph_requests_insert on public.ph_requests;
create policy ph_requests_insert on public.ph_requests for insert
  with check (public.is_leave_manager() or (public.leave_is_mine(employee) and status = 'Pending'));
drop policy if exists ph_requests_update on public.ph_requests;
create policy ph_requests_update on public.ph_requests for update
  using (public.is_leave_manager()) with check (public.is_leave_manager());
drop policy if exists ph_requests_delete on public.ph_requests;
create policy ph_requests_delete on public.ph_requests for delete
  using (public.is_leave_manager() or (public.leave_is_mine(employee) and status = 'Pending'));

-- A person cannot ask for more PH days in a month than there are national holidays in that month.
create or replace function public.ph_check_quota() returns trigger
language plpgsql security definer set search_path = public as $$
declare quota int; used int;
begin
  if auth.uid() is null or public.is_leave_manager() then return new; end if;
  select count(*) into quota from public.public_holidays
    where kind = 'National' and date_trunc('month', day) = date_trunc('month', new.day);
  select count(*) into used from public.ph_requests
    where employee = new.employee and status <> 'Rejected' and date_trunc('month', day) = date_trunc('month', new.day);
  if used >= quota then
    raise exception 'No PH left in this month (% national holiday(s), % already requested).', quota, used;
  end if;
  return new;
end;
$$;
drop trigger if exists ph_requests_quota on public.ph_requests;
create trigger ph_requests_quota before insert on public.ph_requests for each row execute function public.ph_check_quota();

-- Approved PH -> "PH" in the schedule (and gone again when rejected or deleted).
create or replace function public.sync_ph_roster() returns trigger
language plpgsql security definer set search_path = public as $$
declare g text;
begin
  begin
    if tg_op in ('UPDATE', 'DELETE') and old.status = 'Approved' then
      g := public.leave_guide_name(old.employee);
      if g is not null then
        delete from public.guide_roster where guide = g and day = old.day and code = 'PH';
      end if;
    end if;
    if tg_op in ('INSERT', 'UPDATE') and new.status = 'Approved' then
      g := public.leave_guide_name(new.employee);
      if g is not null then
        insert into public.guide_roster (guide, day, code, updated_by, updated_at)
        values (g, new.day, 'PH', auth.uid(), now())
        on conflict (guide, day) do update set code = 'PH', updated_by = auth.uid(), updated_at = now();
      end if;
    end if;
  exception when others then
    null;
  end;
  return null;
end;
$$;
drop trigger if exists ph_requests_sync_roster on public.ph_requests;
create trigger ph_requests_sync_roster after insert or update or delete on public.ph_requests
  for each row execute function public.sync_ph_roster();

-- Only a manager may type "PH" into the schedule directly; everybody else has to ask (ph_requests).
create or replace function public.guard_ph_code() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.code = 'PH' and auth.uid() is not null and not public.is_leave_manager()
     and (tg_op = 'INSERT' or old.code is distinct from 'PH') then
    raise exception 'PH needs approval from a manager. Ask for it on the Izin / Cuti page.';
  end if;
  return new;
end;
$$;
drop trigger if exists guide_roster_guard_ph on public.guide_roster;
create trigger guide_roster_guard_ph before insert or update on public.guide_roster
  for each row execute function public.guard_ph_code();

-- December 2026 of the new rows, copied from the Schedule sheet (nothing is overwritten).
insert into public.guide_roster (guide, day, code)
select v.n, date '2026-12-01' + (t.i::int - 1), t.c
from (values
  ('Romy', 'IB,IB,DO,IB,BVS,P,IB,IB,DO,BVS,BVS,P,DO,IB,IB,IB,IB,P,IB,DO,IB,IB,BVS,IB,PH,DO,BVS,P,BVS,P,BVS'),
  ('Indri', 'BVS,P,BVS,BVS,P,DO,BVS,P,BVS,P,P,DO,BVS,P,BVS,BVS,P,DO,BVS,P,CT,BVS,P,DO,BVS,P,P,BVS,P,DO,PH'),
  ('Gek Mega', 'P,BVS,P,P,DO,BVS,P,BVS,P,PH,DO,BVS,P,BVS,P,P,DO,BVS,P,BVS,BVS,P,DO,BVS,CT,CT,CT,CT,DO,BVS,P'),
  ('Guswin', 'IB,IB,IB,IB,IB,DO,IB,IB,IB,IB,IB,IB,DO,IB,IB,IB,IB,IB,IB,DO,IB,IB,IB,IB,PH,IB,DO,IB,IB,IB,IB'),
  ('Adinda', 'IB,IB,IB,IB,IB,DO,IB,IB,IB,IB,IB,IB,DO,IB,IB,IB,IB,IB,IB,DO,IB,IB,IB,IB,IB,IB,DO,IB,IB,IB,IB'),
  ('Bu Cok', 'IB,IB,IB,IB,IB,DO,IB,IB,IB,IB,IB,IB,DO,IB,IB,IB,IB,IB,IB,DO,IB,IB,IB,IB,IB,IB,DO,IB,IB,IB,IB')
) as v(n, s), unnest(string_to_array(v.s, ',')) with ordinality as t(c, i)
on conflict (guide, day) do nothing;

-- Cuti of December that the sheet already had (Indri 21 Dec, Gek Mega 25-28 Dec) as approved leave, so the quota is right.
insert into public.leave_requests (employee, kind, start_date, end_date, days, reason, perihal, status, decided_at)
select e, 'Cuti', s, f, (f - s) + 1, 'From the Schedule sheet', 'Cuti', 'Approved', now()
from (values ('Indri', date '2026-12-21', date '2026-12-21'), ('Gek Mega', date '2026-12-25', date '2026-12-28')) as x(e, s, f)
where not exists (select 1 from public.leave_requests r where r.employee = x.e and r.start_date = x.s and r.end_date = x.f);

-- PH days of December that the sheet already had, as approved PH.
insert into public.ph_requests (employee, day, note, status, decided_at)
select e, d, 'From the Schedule sheet', 'Approved', now()
from (values ('Romy', date '2026-12-25'), ('Indri', date '2026-12-31'), ('Gek Mega', date '2026-12-10'),
             ('Guswin', date '2026-12-25'), ('Jody', date '2026-12-25'), ('Hans', date '2026-12-25')) as x(e, d)
on conflict (employee, day) do nothing;
