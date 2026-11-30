-- Lunch menu chosen in the booking form (name of the cost catalog item, e.g. "TA Resto 50"). Used for the booking cost.
alter table public.bookings add column if not exists lunch_menu text not null default '';
