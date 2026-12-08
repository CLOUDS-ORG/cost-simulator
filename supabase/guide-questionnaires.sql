-- Guest questionnaires filled in by the guide after a tour (run once in Supabase > SQL Editor > New query > Run). Safe to run again.
-- Requires booking-guides.sql / booking-permissions.sql (has_section) to have been run first.
--
-- One row per questionnaire. A guide can only add and see the forms they filled in themselves, for bookings
-- they can see; office roles with "guides_edit" or "dashboard" see all forms.

create table if not exists public.guide_questionnaires (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings(id) on delete set null,
  tour_date date not null,
  guide text,                          -- guide name as written on the booking
  package text,                        -- booking package text at the time
  form_type text not null,             -- exotic, exotic_crystal, pontoon, snorkeling, east, east_telletubies, west, combination4, combination_kelingking, lembongan
  guest_name text,
  nationality text,
  address text,
  email text,
  answers jsonb not null default '{}'::jsonb,   -- { "Pick-up service": "very_good" | "good" | "poor", ... }
  recommend boolean,                   -- would recommend Alam Bali Santhi: true = YES
  comment text,
  signature text,                      -- PNG data URL of the guest's signature
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists guide_questionnaires_date_idx on public.guide_questionnaires (tour_date);
create index if not exists guide_questionnaires_booking_idx on public.guide_questionnaires (booking_id);

alter table public.guide_questionnaires enable row level security;

drop policy if exists gq_select on public.guide_questionnaires;
create policy gq_select on public.guide_questionnaires for select to authenticated
  using (created_by = auth.uid() or public.has_section('guides_edit') or public.has_section('dashboard'));

drop policy if exists gq_insert on public.guide_questionnaires;
create policy gq_insert on public.guide_questionnaires for insert to authenticated
  with check (
    created_by = auth.uid()
    and public.has_section('guides')
    and (booking_id is null or exists (select 1 from public.bookings b where b.id = booking_id))
  );

drop policy if exists gq_update on public.guide_questionnaires;
create policy gq_update on public.guide_questionnaires for update to authenticated
  using (created_by = auth.uid() or public.has_section('guides_edit'))
  with check (created_by = auth.uid() or public.has_section('guides_edit'));

drop policy if exists gq_delete on public.guide_questionnaires;
create policy gq_delete on public.guide_questionnaires for delete to authenticated
  using (public.has_section('guides_edit'));

-- Google Drive copy (the PDF is made and saved by /api/questionnaire-drive after the guide submits). Safe to run again.
alter table public.guide_questionnaires add column if not exists drive_file_id text;
alter table public.guide_questionnaires add column if not exists drive_url text;
alter table public.guide_questionnaires add column if not exists drive_status text;      -- saved | failed
alter table public.guide_questionnaires add column if not exists drive_error text;
alter table public.guide_questionnaires add column if not exists drive_uploaded_at timestamptz;
