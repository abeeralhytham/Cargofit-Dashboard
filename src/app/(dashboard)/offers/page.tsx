/**
 * TODO — Offers
 *
 * Build the offers table. Load it in a Server Component.
 * Put the reads in src/lib/queries/offers.ts.
 *
 * Table: public.offers
 * There is no route column. Show two routes:
 * - Main: the shipment route, shipment_requests.pickup_city → destination_city
 *   via request_id.
 * - Secondary: the trip route, trips.origin_city → destination_city via trip_id.
 * The carrier is public.profiles.full_name via carrier_id.
 * Also show price_sar (formatSAR), proposed_pickup_at (formatDate), and status.
 * status is offer_status: 'pending' | 'accepted' | 'rejected' | 'withdrawn'.
 * Show it with StatusBadge. request_id links to the shipment.
 * Paginate 20 rows with .range().
 *
 * Do not use supabase.rpc("get_offers") for this table.
 * That function is for one request and returns only 'pending' and 'accepted'.
 *
 * Rules:
 * - Reads go in src/lib/queries/offers.ts.
 * - This page does not accept, reject, or withdraw offers.
 * - Server Component for the rows. Client Component only if you add a filter.
 * - Add loading.tsx and error.tsx in this folder.
 * - Use the anon key only. RLS lets an admin read every offer.
 */

import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { en } from "@/lib/i18n/en"

export default function OffersPage() {
  return (
    <>
      <PageHeader title={en.pages.offers.title} description={en.pages.offers.description} />
      <EmptyState title={en.shell.comingSoon} description={en.shell.comingSoonDescription} />
    </>
  )
}
