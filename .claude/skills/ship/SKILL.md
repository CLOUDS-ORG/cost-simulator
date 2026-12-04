---
name: ship
description: Check, build and open a pull request into bookings-app, then list the Coolify redeploy and any SQL to run.
disable-model-invocation: true
---

# Ship a change

`bookings-app` is the live branch. Coolify deploys it to app.alambalisanthi.com (see `deploy/README.md`).

1. **Install if needed:** run `npm ci` when `node_modules` is missing.
2. **Lint:** `npm run lint`. Fix every error before going on.
3. **Build:** `npm run build`. It must pass; a failed build here is a failed deploy in Coolify.
4. **Review permissions:** if the change touches `supabase/`, `app/api/`, `app/bookings/sections.js`, or who can see what, run the `permissions-reviewer` agent on the diff and fix what it finds.
5. **Pull request:** push the branch and open a PR into `bookings-app`. In the description, write in plain words what changed for the team, then a "To go live" list.
6. **To go live** (in the PR and in your reply):
   - Merge the PR.
   - Any SQL files to run, in order, with the steps from the `new-sql-change` skill.
   - Any new environment variables to add in Coolify > the app > Environment Variables.
   - Coolify > the app > Redeploy (unless Auto Deploy is on).

Never merge, deploy, or run SQL yourself.
