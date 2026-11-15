# Cargofit admin dashboard

Cargofit is a shipment marketplace. This repository is the admin dashboard for the university senior project. Administrators sign in, then review users, shipment requests, trips, vehicles, and offers.

The database is Supabase. The database schema lives in the cargofit-database repository (supabase/migrations/). That schema is the source of truth for tables, columns, enum values, and functions. Row Level Security and the `SECURITY DEFINER` functions there enforce access. This app uses the anon key only.

The pages under the dashboard are placeholders. Each one starts with a TODO that says what to build. See `CONTRIBUTING.md` for where code goes.

## Install and run

Use Node.js with npm.

```bash
npm install
```

Copy `.env.example` to `.env.local` and fill in both values from Supabase: Project Settings → API. Use the project URL and the anon public key.

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). A visitor who is not signed in is sent to `/login`.

## Preview mode

Preview mode lets you click through the dashboard before a Supabase project exists. It runs only when `.env.local` is missing (both public keys empty) and only in development. `next build` and production never enter it.

```bash
npm run dev
```

Open `/login`. The sign-in form is disabled, and the page offers **Enter preview as Admin**. That sets a cookie and opens the shell as `preview@cargofit.local`. A banner says the app is not connected to Supabase. Sign out clears the cookie and returns to `/login`.

Adding the two keys turns preview off by itself: the button, the banner, the cookie, and `/auth/preview` stop working, and sign-in uses Supabase again.

To remove preview mode later, delete `src/lib/preview.ts`, `src/app/auth/preview/route.ts`, and `src/components/shared/preview-banner.tsx`, then delete every branch marked `// PREVIEW:`.

## Environment variables

| Name | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon public key |

`.env.local` stays on your machine. It is listed in `.gitignore`. Do not put the service role key in this app.

## Make a user an admin

Create the user in Supabase Authentication first, then run this in the SQL editor. Replace the email.

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = '...');
```

Signing up creates a `profiles` row with role `customer` or `carrier`. Only this update promotes an account to `admin`. The dashboard calls `is_admin()` after sign-in and signs anyone else out.
