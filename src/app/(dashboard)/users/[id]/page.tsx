/**
 * TODO — User details
 *
 * Build the profile page for the id in the URL.
 * Load it in a Server Component. Put the reads in src/lib/queries/users.ts.
 *
 * Profile: public.profiles where id = this id.
 * Show full_name, phone, role, account_status, and created_at.
 *
 * Related records depend on role (a profile has one role):
 * - customer: public.shipment_requests where customer_id = this id.
 * - carrier: public.vehicles where carrier_id = this id,
 *   and public.trips where carrier_id = this id.
 * - admin: the profile only. An admin does not own requests or vehicles.
 *
 * Paginate each related list at 20 rows with .range().
 *
 * Rules:
 * - Reads go in src/lib/queries/users.ts.
 * - Do not change role or account_status on this page.
 *   Account status changes belong on the Users page, through set_account_status.
 * - Server Component for the data. Client Component only for interaction.
 * - Add loading.tsx and error.tsx in this folder.
 * - Use the anon key only.
 */

import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { en } from "@/lib/i18n/en"

export default function UserDetailsPage() {
  return (
    <>
      <PageHeader
        title={en.pages.userDetails.title}
        description={en.pages.userDetails.description}
      />
      <EmptyState title={en.shell.comingSoon} description={en.shell.comingSoonDescription} />
    </>
  )
}
