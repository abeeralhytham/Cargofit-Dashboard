/**
 * TODO — Vehicles
 *
 * Build the vehicles table. Load it in a Server Component.
 * Put the reads in src/lib/queries/vehicles.ts.
 *
 * Table: public.vehicles
 * Columns: id, carrier_id, vehicle_type, plate_number,
 * cargo_length_cm, cargo_width_cm, cargo_height_cm, max_payload_kg, created_at.
 * carrier_id references public.profiles.id. Show profiles.full_name.
 * Show the cargo box with formatDimensions(cargo_length_cm, cargo_width_cm, cargo_height_cm).
 * The schema stores those three columns in centimetres.
 * max_payload_kg is kilograms.
 * Paginate 20 rows with .range().
 *
 * Rules:
 * - Reads go in src/lib/queries/vehicles.ts.
 * - This page does not insert or update vehicles. Admins can read them (RLS).
 * - Server Component for the rows.
 * - Add loading.tsx and error.tsx in this folder.
 * - Use the anon key only.
 */

import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { en } from "@/lib/i18n/en"

export default function VehiclesPage() {
  return (
    <>
      <PageHeader title={en.pages.vehicles.title} description={en.pages.vehicles.description} />
      <EmptyState title={en.shell.comingSoon} description={en.shell.comingSoonDescription} />
    </>
  )
}
