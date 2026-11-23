# Contributing

The database schema lives in the separate `cargofit_database` repository. Do not change it from this repository.

## Folder map

| Path | Contents |
| --- | --- |
| `src/app` | App Router entry, root layout, and global styles |
| `src/app/(dashboard)` | Admin pages: overview, users, shipments, trips, vehicles, offers, calendar, and settings. The route group is omitted from the URL. |
| `src/app/login` | Sign-in page |
| `src/app/auth` | Preview entry and sign-out |
| `src/app/fonts` | Brand font files |
| `src/components/ui` | shadcn/ui components |
| `src/components/layout` | Sidebar, top bar, and navigation |
| `src/components/shared` | Page header, empty state, status badge, volume text, and preview banner |
| `src/components/calendar` | Calendar UI |
| `src/components/offers` | Offer filters |
| `src/components/overview` | Overview charts and stat cards |
| `src/components/settings` | Account settings |
| `src/components/shipments` | Shipment filters and actions |
| `src/components/trips` | Trip filters and the capacity bar |
| `src/components/users` | User filters, account status, and licence verification |
| `src/components/vehicles` | Vehicle filters |
| `src/lib` | Formatting, capacity, constants, and preview helpers |
| `src/lib/i18n` | English UI strings |
| `src/lib/queries` | Server-side reads |
| `src/lib/supabase` | Browser client, server client, and admin check |
| `src/lib/__tests__` | Unit tests for `src/lib` |
| `src/types` | Generated database types (`database.types.ts`) |
| `src/__tests__` | Unit tests for pages, navigation, and actions |

## Naming

- File names are kebab-case: `status-badge.tsx`, `login-form.tsx`.
- Component names are PascalCase: `StatusBadge`, `LoginForm`.
- Keep one main component in a component file.

## Data and security

Use the anon key only (`NEXT_PUBLIC_SUPABASE_ANON_KEY`). Reads belong in `src/lib/queries`. Writes go through database RPC functions: `cancel_request`, `admin_remove_carrier`, `admin_advance_status`, `set_license_verification`, and `set_account_status`. The dashboard also calls `is_admin` and `active_shipment_count`. Admin actions check the admin role before writing. Show shipment numbers with `formatShipmentRef` and volumes with `VolumeText`.

## Branches, commits, and pull requests

Create a branch from `main`. Use [Conventional Commits](https://www.conventionalcommits.org/), for example `feat(shipments): add city filter` or `fix(trips): correct the fill rate`. Open a pull request back to `main`.

## Before opening a pull request

`npm test`, `npm run lint`, and `npm run build` must pass.
