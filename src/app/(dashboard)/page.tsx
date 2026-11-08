/**
 * TODO — Overview
 *
 * Build the admin home page. Load the data in this Server Component.
 * Put the reads in src/lib/queries/stats.ts.
 *
 * Stat cards (counts):
 * - Customers: public.profiles where role = 'customer'
 * - Carriers: public.profiles where role = 'carrier'
 * - Suspended accounts: public.profiles where account_status = 'suspended'
 * - Open requests: public.shipment_requests where status = 'open'
 *   ('offered' is a different status. Do not include it in this card.)
 * - In-progress requests: public.shipment_requests where status is
 *   'confirmed', 'picked_up', or 'in_transit'
 * - Delivered: public.shipment_requests where status = 'delivered'
 * - Active trips: public.trips where status = 'active'
 *
 * Below the cards, list the 5 newest public.shipment_requests
 * (order by created_at descending). This list is 5 rows, not a paged table.
 *
 * Rules:
 * - Reads go in src/lib/queries/stats.ts.
 * - This page does not mutate data.
 * - Server Component for the data. A Client Component only if you add interaction.
 * - Add loading.tsx and error.tsx in this folder.
 * - Use the anon key only. RLS and the SECURITY DEFINER functions decide
 *   what an admin can read. The database schema lives in the cargofit-database
 *   repository (supabase/migrations/).
 */

import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { en } from "@/lib/i18n/en"

export default function OverviewPage() {
  return (
    <>
      <PageHeader title={en.pages.overview.title} description={en.pages.overview.description} />
      <EmptyState title={en.shell.comingSoon} description={en.shell.comingSoonDescription} />
    </>
  )
}
