-- Izin / Cuti (leave) for Alam Bali Santhi staff.
-- Quota 12 days a year per person (as in the Schedule sheet, tab "CT Summary").
-- Everybody sees only their own row; managers (GOD, Operations & Finance, Admin Manager) see and approve all.
-- Run once in the Supabase SQL editor. Safe to run again.

create table if not exists public.leave_employees (
  name text primary key,                       -- short name used in the sheet: "Sri", "Mang Beby"
  full_name text not null,                     -- name printed on the form
  department text not null,                    -- Guide / Reservation / Sales & Marketing
  division text not null,                      -- printed on the form: OPERATIONAL / RESERVATION / SALES & MARKETING
  supervisor_name text,                        -- signs "Hormat saya," on the left of the form
  annual_quota int not null default 12,
  opening_2026 int not null default 0,         -- cuti already taken in 2026 before the app (Jan-Nov from the CT Summary sheet)
  profile_id uuid references public.profiles(id) on delete set null,
  active boolean not null default true,
  sort_order int not null default 0
);

create table if not exists public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  employee text not null references public.leave_employees(name) on update cascade on delete cascade,
  kind text not null default 'Cuti' check (kind in ('Cuti', 'Izin')),   -- Cuti uses the quota, Izin does not
  start_date date not null,
  end_date date not null,
  days int not null check (days > 0),
  reason text,
  perihal text,
  status text not null default 'Pending' check (status in ('Pending', 'Approved', 'Rejected')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  check (end_date >= start_date)
);
create index if not exists leave_requests_employee_idx on public.leave_requests (employee, start_date);

create table if not exists public.leave_settings (
  key text primary key,
  value text not null
);

-- Is the signed-in user a manager of leave?
create or replace function public.is_leave_manager() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.status = 'Approved'
      and p.role in ('GOD', 'Operations & Finance', 'Admin Manager')
  );
$$;

-- Does this employee row belong to the signed-in user? (explicit link, or the account name contains the short name)
create or replace function public.leave_is_mine(emp text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.leave_employees e
    join public.profiles p on p.id = auth.uid() and p.status = 'Approved'
    where e.name = emp
      and (
        e.profile_id = p.id
        or (e.profile_id is null and p.name is not null
            and lower(regexp_replace(p.name, '[^a-zA-Z ]', '', 'g')) ~ ('(^| )' || lower(regexp_replace(e.name, '[^a-zA-Z ]', '', 'g')) || '( |$)'))
      )
  );
$$;

alter table public.leave_employees enable row level security;
alter table public.leave_requests enable row level security;
alter table public.leave_settings enable row level security;

drop policy if exists leave_employees_select on public.leave_employees;
create policy leave_employees_select on public.leave_employees for select
  using (public.is_leave_manager() or public.leave_is_mine(name));
drop policy if exists leave_employees_write on public.leave_employees;
create policy leave_employees_write on public.leave_employees for all
  using (public.is_leave_manager()) with check (public.is_leave_manager());

drop policy if exists leave_requests_select on public.leave_requests;
create policy leave_requests_select on public.leave_requests for select
  using (public.is_leave_manager() or public.leave_is_mine(employee));
drop policy if exists leave_requests_insert on public.leave_requests;
create policy leave_requests_insert on public.leave_requests for insert
  with check (public.is_leave_manager() or (public.leave_is_mine(employee) and status = 'Pending'));
drop policy if exists leave_requests_update on public.leave_requests;
create policy leave_requests_update on public.leave_requests for update
  using (public.is_leave_manager() or (public.leave_is_mine(employee) and status = 'Pending'))
  with check (public.is_leave_manager() or (public.leave_is_mine(employee) and status = 'Pending'));
drop policy if exists leave_requests_delete on public.leave_requests;
create policy leave_requests_delete on public.leave_requests for delete
  using (public.is_leave_manager() or (public.leave_is_mine(employee) and status = 'Pending'));

drop policy if exists leave_settings_select on public.leave_settings;
create policy leave_settings_select on public.leave_settings for select
  using (public.is_leave_manager() or exists (select 1 from public.profiles p where p.id = auth.uid() and p.status = 'Approved'));
drop policy if exists leave_settings_write on public.leave_settings;
create policy leave_settings_write on public.leave_settings for all
  using (public.is_leave_manager()) with check (public.is_leave_manager());

-- Opening data: the 13 people of the CT Summary sheet. opening_2026 = CT taken Jan-Nov 2026 (December and later come from the app).
insert into public.leave_employees (name, full_name, department, division, supervisor_name, annual_quota, opening_2026, sort_order) values
  ('Wira Yuda', 'Wira Yuda', 'Guide', 'OPERATIONAL', 'Thopan Kusmardianto', 12, 11, 1),
  ('Sri', 'Ni Nyoman Sri Astini', 'Guide', 'OPERATIONAL', 'Thopan Kusmardianto', 12, 9, 2),
  ('April', 'April', 'Guide', 'OPERATIONAL', 'Thopan Kusmardianto', 12, 1, 3),
  ('Mang Beby', 'Mang Beby', 'Guide', 'OPERATIONAL', 'Thopan Kusmardianto', 12, 9, 4),
  ('Jody', 'Jody', 'Guide', 'OPERATIONAL', 'Thopan Kusmardianto', 12, 0, 5),
  ('Hans', 'Hans', 'Guide', 'OPERATIONAL', 'Thopan Kusmardianto', 12, 0, 6),
  ('Topan', 'Thopan Kusmardianto', 'Guide', 'OPERATIONAL', null, 12, 6, 7),
  ('Romy', 'Romy', 'Reservation', 'RESERVATION', null, 12, 16, 8),
  ('Indri', 'Indri', 'Reservation', 'RESERVATION', null, 12, 6, 9),
  ('Gek Mega', 'Gek Mega', 'Reservation', 'RESERVATION', null, 12, 4, 10),
  ('Guswin', 'Guswin', 'Sales & Marketing', 'SALES & MARKETING', null, 12, 3, 11),
  ('Adinda', 'Adinda', 'Sales & Marketing', 'SALES & MARKETING', null, 12, 6, 12),
  ('Bu Cok', 'Bu Cok', 'Sales & Marketing', 'SALES & MARKETING', null, 12, 4, 13)
on conflict (name) do nothing;

insert into public.leave_settings (key, value) values
  ('manager_name', 'Ida Bagus Surya Dharma'),
  ('company_name', 'PT. ALAM BALI SANTHI'),
  ('company_address', 'Jl.Bypass Ngurah Rai No.21 Sanur, Bali – Indonesia'),
  ('company_contact', 'Email : info@alambalisanthi.com | Phone 0853 8338 3557')
on conflict (key) do nothing;
