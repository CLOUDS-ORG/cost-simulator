---
name: new-sql-change
description: Write a database change for this app as a new SQL file in supabase/ that is safe to run twice, keeps permissions in sync, and ends with plain steps for running it in the Supabase SQL Editor.
---

# New SQL change

The database is Supabase (Postgres). There are no migrations: each change is a `.sql` file in `supabase/` that a person pastes into Supabase > SQL Editor and runs by hand. So every file must be safe to run again.

## Steps

1. **Look before writing.** If the Supabase MCP is connected (read-only), check the live tables, columns and policies involved. Otherwise read the existing `supabase/*.sql` files that create them. Name what you checked.
2. **Name the file** `supabase/booking-<topic>.sql` (or `<topic>.sql` for app-wide tables). Start it with a comment saying what it does and whether it must run after another file.
3. **Write it so it can run twice:**
   - `create table if not exists`, `alter table ... add column if not exists`, `create index if not exists`
   - `create or replace function`
   - `drop policy if exists "<name>" on <table>;` before each `create policy`
   - `drop trigger if exists` before `create trigger`
   - `insert ... on conflict do nothing` (or `do update`) for seed rows
4. **Security on every new table:** `alter table ... enable row level security;`, policies using the existing helpers (`public.is_active_user()`, `public.has_section('<key>')`, `public.is_accounting()`, `public.is_god()`), and `revoke all on <table> from anon;`. Never leave a table without policies.
5. **Keep permissions in sync.** A new permission key, or a change to which role gets which section, must change all of these together:
   - `has_section()`: it is redefined in several files; the newest one (by git history) is the live one. Grep `supabase/` for `function public.has_section` and change that definition.
   - `PERMISSIONS` and the role defaults in `app/bookings/sections.js`
   - `ALL_PERMS` and `allowedPerms()` in `app/api/admin/users/route.js`
   Booking Staff must never see money or quotes; guides see only their own bookings and schedule; freelance and partner roles never get dashboard, accounting or guides_edit.
6. **Finish with steps for the person**, in plain words:
   1. Open Supabase > SQL Editor > New query.
   2. Paste the whole of `supabase/<file>.sql` and click Run.
   3. What they should see if it worked (for example "Success. No rows returned").
   4. Whether the app needs a redeploy in Coolify too.

Never run SQL against the live database yourself. The Supabase MCP is read-only on purpose.
