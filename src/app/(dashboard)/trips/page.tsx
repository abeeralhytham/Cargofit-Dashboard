/**
 * TODO — Trips
 *
 * Build the trips table. Load it in a Server Component.
 * Put the reads in src/lib/queries/trips.ts.
 *
 * Table: public.trips
 * Columns: id, carrier_id, vehicle_id, origin_city, destination_city,
 * departure_date, arrival_date, available_weight_kg, available_volume_m3, status.
 * carrier_id references public.profiles.id. Show profiles.full_name.
 * vehicle_id references public.vehicles.id.
 * status is trip_status: 'active' | 'completed' | 'cancelled'.
 * Show it with StatusBadge.
 * available_weight_kg is kilograms. available_volume_m3 is cubic metres.
 * Format the dates with formatDate.
 * Paginate 20 rows with .range().
 *
 * Rules:
 * - Reads go in src/lib/queries/trips.ts.
 * - This page does not insert or update trips. Admins can read them (RLS).
 * - Server Component for the rows. Client Component only if you add a filter.
 * - Add loading.tsx and error.tsx in this folder.
 * - Use the anon key only.
 */

import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { en } from "@/lib/i18n/en"

export default function TripsPage() {
  return (
    <>
      <PageHeader title={en.pages.trips.title} description={en.pages.trips.description} />
      <EmptyState title={en.shell.comingSoon} description={en.shell.comingSoonDescription} />
    </>
  )
}
