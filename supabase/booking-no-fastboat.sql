-- "No fast boat" flag on a booking: no boat ticket, so no boat cost in accounting and the dashboard.
-- Safe to run more than once. Run in the Supabase SQL editor BEFORE the app version that saves this field.
alter table public.bookings add column if not exists no_fastboat boolean not null default false;
