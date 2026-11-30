-- Quick packages for the booking form (like the Quick Package Shortcuts in the Cost simulator) and
-- "not included" parts per booking (a package may have no snorkeling, no lunch, no fast boat, ...).
-- Safe to run more than once. Run in the Supabase SQL editor BEFORE the app version that uses them.

-- 1. Parts a booking does NOT include: any of car, boat, snorkeling, lunch, guide, transfer, extras.
--    A part listed here has no cost line in Accounting and the Dashboard.
alter table public.bookings add column if not exists not_included text[] not null default '{}';
-- The earlier "No fast boat" flag becomes the "boat" entry.
update public.bookings set not_included = array_append(not_included, 'boat')
  where coalesce(no_fastboat, false) and not ('boat' = any(not_included));

-- 2. Quick packages. Everybody who sees bookings may read them; accounts with the Vendor lists permission edit them.
create table if not exists public.booking_quick_packages (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  tour_package text not null default '',
  wording text not null default '',
  inclusions text[] not null default '{}',
  not_included text[] not null default '{}',
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.booking_quick_packages enable row level security;

drop policy if exists booking_quick_packages_read on public.booking_quick_packages;
create policy booking_quick_packages_read on public.booking_quick_packages for select to authenticated
  using (public.has_section('bookings') or public.has_section('lists'));
drop policy if exists booking_quick_packages_insert on public.booking_quick_packages;
create policy booking_quick_packages_insert on public.booking_quick_packages for insert to authenticated
  with check (public.has_section('lists'));
drop policy if exists booking_quick_packages_update on public.booking_quick_packages;
create policy booking_quick_packages_update on public.booking_quick_packages for update to authenticated
  using (public.has_section('lists')) with check (public.has_section('lists'));
drop policy if exists booking_quick_packages_delete on public.booking_quick_packages;
create policy booking_quick_packages_delete on public.booking_quick_packages for delete to authenticated
  using (public.has_section('lists'));
revoke all on public.booking_quick_packages from anon;

-- 3. Starting packages, from the Cost simulator shortcuts (West, East, Combination) and the Exotic template.
--    Only when the table is empty; change them afterwards on the Vendor lists page.
insert into public.booking_quick_packages (label, tour_package, wording, inclusions, not_included, sort_order)
select * from (values
  ('West Nusa Penida Tour', 'West Tour', '',
    array['Fast Boat','Lunch','Retribution Island','Snack Box + Mineral Water'], array['snorkeling','guide','transfer'], 1),
  ('East Nusa Penida Tour', 'East Tour', '',
    array['Fast Boat','Lunch','Retribution Island','Snack Box + Mineral Water','Diamond & Atuh Entry'], array['snorkeling','guide','transfer'], 2),
  ('West + East Combination', 'Combination', '',
    array['Fast Boat','Lunch','Retribution Island','Snack Box + Mineral Water','Diamond & Atuh Entry'], array['snorkeling','guide','transfer'], 3),
  ('Exotic 4 Places', 'Exotic 4 Places',
    'West Tour Package + Snorkeling 4 Places (Angel Billabong, Broken Beach, Kelingking Cliff) + (Manta Bay, Crystal Bay, Gamat Bay, Wall/Jetty)',
    array['Boat transfer Sanur- Nusa Penida (Return)','Hotel return transfer in Bali','Private Snorkeling Boat by Ocean Rider (Snorkeling Siang) booked by ABS','Snorkeling Gear (Mask, Snorkel, Fin)','1 x Lunch at {restaurant}','Private guide from ABS','Cover Insurance'],
    array[]::text[], 4)
) as v(label, tour_package, wording, inclusions, not_included, sort_order)
where not exists (select 1 from public.booking_quick_packages);
