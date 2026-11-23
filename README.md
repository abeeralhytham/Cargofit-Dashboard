# Cargofit admin dashboard

The Cargofit admin dashboard is used to manage users and verify carrier licences, monitor shipments, trips, vehicles and offers, view the calendar and overview, and handle problem shipments (cancel, remove a carrier, or advance status). Shipments show a CF-xxxxxx reference. The database schema lives in the separate `cargofit_database` repository, which is the source of truth.

## Tech stack

- Next.js (App Router)
- TypeScript
- Tailwind CSS
- shadcn/ui
- Supabase (Auth, PostgreSQL, Row Level Security)
- Jest

## Getting started

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Use the anon key only.
3. Start the app with `npm run dev` and open [http://localhost:3000](http://localhost:3000).

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm test` | Run unit tests |
| `npm run lint` | Run ESLint |
| `npm run build` | Create the production build |

## Preview mode

Preview mode runs in development when `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are empty. The sign-in page offers **Enter preview as Admin**, and a banner states that Supabase is not configured. Setting both values, or running a production build, turns preview mode off.

## Testing

Unit tests use Jest and live in `__tests__` folders. Integration tests are in `cargofit_database`.
