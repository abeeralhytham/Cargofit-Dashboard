/**
 * TODO — Trip details
 *
 * Build the trip page for the id in the URL.
 * Load it in a Server Component. Put the trip read in src/lib/queries/trips.ts.
 *
 * Trip: public.trips where id = this id.
 * Show carrier_id (profiles.full_name), vehicle_id, origin_city,
 * destination_city, departure_date, arrival_date, available_weight_kg,
 * available_volume_m3, and status (trip_status).
 *
 * Linked offers: public.offers where trip_id = this id.
 * Columns: id, request_id, carrier_id, price_sar, proposed_pickup_at, status
 * (offer_status). Format price_sar with formatSAR.
 *
 * Rules:
 * - Reads go in src/lib/queries/trips.ts. The offer list may live in
 *   src/lib/queries/offers.ts instead.
 * - This page does not mutate trips or offers.
 * - Server Component for the data.
 * - Add loading.tsx and error.tsx in this folder.
 * - Use the anon key only.
 */

import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { en } from "@/lib/i18n/en"

export default function TripDetailsPage() {
  return (
    <>
      <PageHeader title={en.pages.tripDetails.title} description={en.pages.tripDetails.description} />
      <EmptyState title={en.shell.comingSoon} description={en.shell.comingSoonDescription} />
    </>
  )
}
