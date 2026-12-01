-- Guide schedule follows the bookings (run once in Supabase > SQL Editor > New query > Run). Safe to run again.
-- Requires booking-guides.sql. When a guide is put on a booking (new booking, or the guide, date or status changes),
-- that guide's cell in the guide schedule for that day is filled in:
--   G  the package, notes or guest names say "group"
--   S  the booking includes snorkeling (and snorkeling is not in its "not included" list)
--   T  any other tour
-- It only fills an empty cell, or raises M / S / T to a stronger code (S < T < G). It never lowers a code and never touches
-- DO, DO REQ, DC, CT, PH or INSP. A guide name is matched like on the Guide schedule page ("Beby" -> "Mang Beby").

create or replace function public.guide_code_for_booking(b public.bookings) returns text
language sql immutable as $$
  select case
    when (coalesce(b.package, '') || ' ' || coalesce(b.special_request, '') || ' ' || coalesce(array_to_string(b.guest_names, ' '), '')) ilike '%group%' then 'G'
    when (coalesce(b.package, '') || ' ' || coalesce(array_to_string(b.inclusions, ' '), '') || ' ' || coalesce(b.snorkeling_vendor, '')) ilike '%snorkel%'
         and not ('snorkeling' = any (coalesce(b.not_included, '{}'))) then 'S'
    else 'T'
  end
$$;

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
      select name into g from public.guide_staff where lower(name) = tok;
      if g is null then
        select count(*), min(name) into n, g from public.guide_staff
          where tok = any (string_to_array(lower(name), ' ')) or lower(name) = any (string_to_array(tok, ' '));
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
    null; -- the schedule is a convenience: never block saving a booking
  end;
  return new;
end;
$$;

drop trigger if exists bookings_sync_guide_roster on public.bookings;
create trigger bookings_sync_guide_roster
  after insert or update of guide, activity_date, status on public.bookings
  for each row execute function public.sync_guide_roster();
