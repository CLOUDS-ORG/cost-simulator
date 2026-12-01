-- Izin / Cuti -> Guide schedule.
-- When a guide has a Cuti request (Pending or Approved), every day of it is set to "CT" in the guide schedule.
-- Rejecting, deleting or changing the dates of the request takes the "CT" cells it set away again
-- (unless another active Cuti request of the same person still covers that day). Izin does not touch the schedule.
-- Run once in the Supabase SQL editor. Safe to run again.

create or replace function public.leave_guide_name(emp text) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select g.name from public.guide_staff g where lower(g.name) = lower(emp) limit 1),
    (select min(g.name) from public.guide_staff g
      where lower(g.name) ~ ('(^| )' || lower(regexp_replace(emp, '[^a-zA-Z ]', '', 'g')) || '( |$)')
      having count(*) = 1)
  );
$$;

create or replace function public.sync_leave_roster() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  g text;
  d date;
begin
  begin
    if tg_op in ('UPDATE', 'DELETE') and old.kind = 'Cuti' and old.status <> 'Rejected' then
      select public.leave_guide_name(e.name) into g
        from public.leave_employees e where e.name = old.employee and e.department = 'Guide';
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
      select public.leave_guide_name(e.name) into g
        from public.leave_employees e where e.name = new.employee and e.department = 'Guide';
      if g is not null then
        for d in select generate_series(new.start_date, new.end_date, interval '1 day')::date loop
          insert into public.guide_roster (guide, day, code, updated_by, updated_at)
          values (g, d, 'CT', auth.uid(), now())
          on conflict (guide, day) do update set code = 'CT', updated_by = auth.uid(), updated_at = now();
        end loop;
      end if;
    end if;
  exception when others then
    null; -- never block a leave request because the schedule could not be updated
  end;
  return null;
end;
$$;

drop trigger if exists leave_requests_sync_roster on public.leave_requests;
create trigger leave_requests_sync_roster
  after insert or update or delete on public.leave_requests
  for each row execute function public.sync_leave_roster();

-- Fill the schedule for requests that already exist (Sri 12-13 Dec 2026).
insert into public.guide_roster (guide, day, code, updated_by, updated_at)
select public.leave_guide_name(r.employee), d::date, 'CT', null, now()
from public.leave_requests r
join public.leave_employees e on e.name = r.employee and e.department = 'Guide'
cross join lateral generate_series(r.start_date, r.end_date, interval '1 day') d
where r.kind = 'Cuti' and r.status <> 'Rejected' and public.leave_guide_name(r.employee) is not null
on conflict (guide, day) do update set code = 'CT', updated_at = now();
