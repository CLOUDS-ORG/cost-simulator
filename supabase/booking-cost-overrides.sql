-- Manual cost for one cost line of a booking (e.g. the private snorkeling price after a vendor discount).
-- Same access as booking_finance: accounting writes, accounting/dashboard read.
create table if not exists public.booking_cost_overrides (
  booking_id uuid not null references public.bookings(id) on delete cascade,
  category text not null,
  amount numeric not null,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id),
  primary key (booking_id, category)
);
alter table public.booking_cost_overrides enable row level security;

drop policy if exists booking_cost_overrides_read on public.booking_cost_overrides;
create policy booking_cost_overrides_read on public.booking_cost_overrides for select to authenticated
  using (public.has_section('accounting') or public.has_section('dashboard'));
drop policy if exists booking_cost_overrides_write on public.booking_cost_overrides;
create policy booking_cost_overrides_write on public.booking_cost_overrides for all to authenticated
  using (public.is_accounting()) with check (public.is_accounting());
revoke all on public.booking_cost_overrides from anon;
