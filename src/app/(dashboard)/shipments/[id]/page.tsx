/**
 * TODO — Shipment details
 *
 * Build the request page for the id in the URL.
 * Load it in a Server Component. Put the reads in src/lib/queries/shipments.ts
 * (offers for this request can be read here or from src/lib/queries/offers.ts).
 *
 * Request: public.shipment_requests where id = this id.
 * Addresses: pickup_address, pickup_city, pickup_lat, pickup_lng,
 * destination_address, destination_city, destination_lat, destination_lng,
 * and preferred_pickup_date.
 *
 * Packages: public.packages where request_id = this id.
 * Columns: description, length_cm, width_cm, height_cm, weight_kg,
 * quantity, dimension_source ('manual' | 'estimated').
 * Format size with formatDimensions. Lengths are centimetres.
 *
 * Offers: public.offers where request_id = this id.
 * Columns: id, carrier_id, trip_id, price_sar, proposed_pickup_at, status.
 * status is offer_status: 'pending' | 'accepted' | 'rejected' | 'withdrawn'.
 * Carrier name is public.profiles.full_name via carrier_id.
 * Read public.offers directly. supabase.rpc("get_offers") returns only
 * 'pending' and 'accepted', so it hides rejected and withdrawn offers.
 * The accepted offer is shipment_requests.accepted_offer_id.
 *
 * Timeline: public.status_history where request_id = this id,
 * ordered by changed_at. Columns: status, changed_by, note, changed_at.
 * changed_by references public.profiles.id.
 *
 * Cancel (Client Component, UC-15): supabase.rpc("cancel_request", { p_request, p_reason }).
 * An admin must send a non-empty p_reason.
 * The function rejects the call when status is 'delivered' or 'cancelled'.
 * It stores cancel_reason and cancelled_by, and writes a status_history row.
 *
 * Rules:
 * - Reads go in src/lib/queries/shipments.ts.
 * - The only mutation on this page is supabase.rpc("cancel_request").
 * - Server Component for the data. Client Component for the cancel dialog.
 * - Add loading.tsx and error.tsx in this folder.
 * - Use the anon key only.
 */

import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { en } from "@/lib/i18n/en"

export default function ShipmentDetailsPage() {
  return (
    <>
      <PageHeader
        title={en.pages.shipmentDetails.title}
        description={en.pages.shipmentDetails.description}
      />
      <EmptyState title={en.shell.comingSoon} description={en.shell.comingSoonDescription} />
    </>
  )
}
