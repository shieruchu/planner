# Privacy — Planner

- **Last updated:** 2026-12-13
- **App:** https://shieruchu.github.io/planner/
- **Repository:** https://github.com/shieruchu/planner
- **Contact:** open an issue at https://github.com/shieruchu/planner/issues (do not post secrets or personal data)

## What the planner stores

| Data | Where | Why |
|---|---|---|
| Task titles, dates, optional times, steps and done flags | Guest mode: `localStorage` in your browser (`cute-planner:v1`). Signed-in: Supabase Postgres (`planner_state.tasks`) | To show your calendar and sync it between devices |
| Google account email and Google user id | Supabase Auth | To identify your planner row and show the signed-in email |
| Supabase session tokens | `localStorage` of the browser (`sb-<project>-auth-token`) | To keep you signed in and refresh the session |
| Demo account email/password | Supabase Auth (synthetic accounts only) | Reviewers can try cloud sync without Google |

No analytics, advertising, tracking pixels, cookies for profiling, or third-party scripts are used. The app does not ask for contacts, location, files, calendar access, or Google profile data beyond the basic `openid`, `email` and `profile` claims used by Supabase Auth.

## Guest mode

Without signing in, everything stays in this browser. The guest document is not uploaded. If you later sign in and choose **Bring my tasks**, a copy is written to your account; the browser copy is kept separately and is not deleted automatically.

## Processors

- **Supabase** (hosted Postgres, Auth and Realtime) — stores account email and the planner document for signed-in users.
- **Google** — performs OAuth sign-in and shares the basic account email with Supabase Auth.
- **Nager.Date** and **Open-Meteo** — public holiday and weather lookups. They receive a date/year or fixed Moscow coordinates only; task contents are never sent. The queries are read-only and are not stored.

## Retention and deletion

- Guest data stays until you clear site data or delete tasks.
- Cloud data stays while the account exists. Deleting the Supabase Auth user removes the planner row through the database cascade.
- To request deletion, open a repository issue from the account or include the account email; no password is needed. Do not post personal data in public issues beyond the account email.
- A dedicated **Delete all my plans** button is planned for the next UI step; until then, deleting the Supabase user is the supported path.

## Security

Cloud rows are protected by Postgres Row Level Security: a signed-in user can only read or write the row where `auth.uid() = user_id`. The public `anon` key is safe to ship; the service role key is never used in the client. Session tokens live in `localStorage`, so a script running on the same origin could read them — the app has no third-party scripts and ships a strict Content-Security-Policy. See [SECURITY.md](SECURITY.md).

## Children

The planner is not directed at children and does not knowingly collect data from them.

## Changes

This document is versioned with the repository; material changes will be noted in the commit history. For the earlier local-only version, no server-side data existed.
