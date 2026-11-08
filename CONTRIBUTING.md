# Contributing

This is the shared skeleton. Build your page inside it. The database schema lives in the cargofit-database repository (supabase/migrations/). Do not edit it from this repository. If a column or function you need is missing, ask before inventing one.

## Where code goes

```text
src/app/login/                         Sign-in page
src/app/auth/sign-out/route.ts         Clears the session (already done)
src/app/(dashboard)/                   Admin pages. The layout checks is_admin()
src/components/ui/                     shadcn components. Add more with the shadcn CLI
src/components/layout/                 Sidebar, top bar, mobile nav. Navigation lives in nav-items.ts
src/components/shared/                 PageHeader, EmptyState, StatusBadge
src/components/<feature>/              Client Components for that feature
src/lib/supabase/                      Browser client, server client, admin check
src/lib/queries/                       Read-only Supabase queries, one file per feature
src/lib/i18n/en.ts                     UI strings
src/lib/format.ts                      Dates (Asia/Riyadh), SAR, and dimensions (cm)
src/lib/constants.ts                   Labels and badge colors for the schema enums
src/types/database.types.ts            Replace with generated Supabase types
```

A route group named `(dashboard)` does not appear in the URL. `src/app/(dashboard)/users/page.tsx` is `/users`.

## Naming

- Files are kebab-case: `status-badge.tsx`, `login-form.tsx`.
- Components are PascalCase: `StatusBadge`, `LoginForm`.
- One main component per file, with the same name as the file.

## Data and security

- Put reads in `src/lib/queries/<feature>.ts`. Call those functions from a Server Component.
- Change data only with `supabase.rpc(...)`. Do not update status or account columns yourself. The functions are `set_account_status`, `active_shipment_count`, and `cancel_request` for the admin pages. `is_admin` is already used by the layout.
- Use a Client Component only for interaction: filters, search, dialogs, and buttons.
- Paginate tables at 20 rows with `.range()`.
- Add `loading.tsx` and `error.tsx` beside each page you finish.
- Use `NEXT_PUBLIC_SUPABASE_ANON_KEY` only. Access is enforced by Row Level Security and the `SECURITY DEFINER` functions in the database schema. The database schema lives in the cargofit-database repository (supabase/migrations/).
- Show enum values with `StatusBadge` and the maps in `src/lib/constants.ts`.

Generate database types when you have a project id, and replace `src/types/database.types.ts`:

```bash
npx supabase gen types typescript --project-id <id> > src/types/database.types.ts
```

## Add a page to the sidebar

1. Add `src/app/(dashboard)/<name>/page.tsx`.
2. Add a title in `src/lib/i18n/en.ts`.
3. Add one object to `navItems` in `src/components/layout/nav-items.ts` (title, href, lucide icon).
4. Add `src/lib/queries/<name>.ts` and `src/components/<name>/` if the page loads data.

The sidebar, the mobile menu, and the top-bar title all read `navItems`. A detail route such as `/users/[id]` should not get its own item. `titleForPath` in the same file sets the top-bar title for those routes.

## Page ownership

Leave Owner blank until the team assigns the page.

| Page | Owner | Status |
| --- | --- | --- |
| Overview (`/`) |  | Placeholder |
| Users (`/users`) |  | Placeholder |
| User details (`/users/[id]`) |  | Placeholder |
| Shipments (`/shipments`) |  | Placeholder |
| Shipment details (`/shipments/[id]`) |  | Placeholder |
| Trips (`/trips`) |  | Placeholder |
| Trip details (`/trips/[id]`) |  | Placeholder |
| Vehicles (`/vehicles`) |  | Placeholder |
| Offers (`/offers`) |  | Placeholder |
| Login (`/login`) |  | Ready |
