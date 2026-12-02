-- Task board on the Dashboard and the welcome page (run once in Supabase > SQL Editor > New query > Run).
-- Safe to run again. Requires booking-guides.sql (the latest has_section()) to have been run first.
--
-- Who can do what (enforced here, not only in the app):
--   * Everyone signed in and approved sees the tasks given to them and can move them (To do / Doing / Done).
--   * Everyone can add a task for themselves, and edit or delete the tasks they wrote for themselves.
--   * People with the "dashboard" permission (Operations & Finance, Admin Manager, GOD, or anyone given it in
--     Accounts & permissions) see every task, give tasks to anyone, and edit or delete any task.
--   * Someone who only received a task can change its status, nothing else.

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(btrim(title)) between 1 and 200),
  notes text not null default '' check (length(notes) <= 2000),
  assignee_id uuid not null references public.profiles(id) on delete cascade,
  assignee_name text not null default '',
  due_date date,
  status text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  -- Empty once the account that wrote the task is deleted; created_by_name keeps showing who it was.
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_by_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Databases where an earlier version of this script already ran.
alter table public.tasks alter column created_by drop not null;
create index if not exists tasks_assignee_idx on public.tasks (assignee_id, status);

-- Names are filled in by the database (not sent by the browser) so they cannot be faked,
-- and someone who only received a task can change nothing but its status.
create or replace function public.tasks_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.assignee_name := coalesce((select name from public.profiles where id = new.assignee_id), '');
  if tg_op = 'INSERT' then
    new.created_by := auth.uid();
    new.created_by_name := coalesce((select name from public.profiles where id = auth.uid()), '');
    new.created_at := now();
  else
    -- Keep who wrote it, except when the database clears it because that account was deleted.
    new.created_by := case when new.created_by is null then null else old.created_by end;
    new.created_by_name := old.created_by_name;
    new.created_at := old.created_at;
    if not public.has_section('dashboard') and old.created_by is distinct from auth.uid()
       and (new.title, new.notes, new.assignee_id, new.due_date) is distinct from (old.title, old.notes, old.assignee_id, old.due_date) then
      raise exception 'You can only change the status of a task given to you.';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists tasks_guard on public.tasks;
create trigger tasks_guard before insert or update on public.tasks for each row execute function public.tasks_guard();

alter table public.tasks enable row level security;

drop policy if exists tasks_read on public.tasks;
create policy tasks_read on public.tasks for select to authenticated
  using (public.is_active_user() and (assignee_id = auth.uid() or public.has_section('dashboard')));

drop policy if exists tasks_insert on public.tasks;
create policy tasks_insert on public.tasks for insert to authenticated
  with check (public.has_section('dashboard') or (public.is_active_user() and assignee_id = auth.uid()));

drop policy if exists tasks_update on public.tasks;
create policy tasks_update on public.tasks for update to authenticated
  using (public.has_section('dashboard') or (public.is_active_user() and assignee_id = auth.uid()))
  with check (public.has_section('dashboard') or (public.is_active_user() and assignee_id = auth.uid()));

drop policy if exists tasks_delete on public.tasks;
create policy tasks_delete on public.tasks for delete to authenticated
  using (public.has_section('dashboard') or (public.is_active_user() and assignee_id = auth.uid() and created_by = auth.uid()));

revoke all on public.tasks from anon;

-- People a task can be given to (approved accounts), for the "Give to" list. Only for people with the dashboard
-- permission; everyone else gets an empty list (they can only add tasks for themselves).
create or replace function public.task_team() returns table (id uuid, name text, role text)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, p.role from public.profiles p
  where p.status = 'Approved' and public.has_section('dashboard')
  order by p.name;
$$;
revoke all on function public.task_team() from public, anon;
grant execute on function public.task_team() to authenticated;
