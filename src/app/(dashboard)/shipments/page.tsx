/**
 * TODO — Shipments
 *
 * Build the shipment request table. Load it in a Server Component.
 * Put the reads in src/lib/queries/shipments.ts.
 *
 * Table: public.shipment_requests
 * Useful columns: id, customer_id, pickup_city, destination_city,
 * preferred_pickup_date, status, created_at.
 * customer_id references public.profiles.id. Show profiles.full_name.
 * status is request_status: 'open' | 'offered' | 'confirmed' | 'picked_up'
 * | 'in_transit' | 'delivered' | 'cancelled'.
 * Filter by status. Show it with StatusBadge.
 * Format preferred_pickup_date and created_at with formatDate.
 * Paginate 20 rows with .range().
 *
 * Rules:
 * - Reads go in src/lib/queries/shipments.ts.
 * - This list page does not change status. Cancellation belongs on the detail page
 *   and must call supabase.rpc("cancel_request").
 * - Server Component for the rows. Client Component for the status filter.
 * - Add loading.tsx and error.tsx in this folder.
 * - Use the anon key only. RLS lets an admin read requests through can_see_request.
 */

import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { en } from "@/lib/i18n/en"

export default function ShipmentsPage() {
  return (
    <>
      <PageHeader
        title={en.pages.shipments.title}
        description={en.pages.shipments.description}
      />
      <EmptyState title={en.shell.comingSoon} description={en.shell.comingSoonDescription} />
    </>
  )
}
