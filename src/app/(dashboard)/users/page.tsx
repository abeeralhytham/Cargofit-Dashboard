/**
 * TODO — Users (UC-14)
 *
 * Build the profiles table. Load it in a Server Component.
 * Put the reads in src/lib/queries/users.ts.
 *
 * Table: public.profiles
 * Columns: full_name, phone, role, account_status, created_at.
 * Also select id. The actions need it, and it matches auth.users.id.
 * role is user_role: 'customer' | 'carrier' | 'admin'.
 * account_status is 'active' | 'suspended'.
 * Show role and account_status with StatusBadge.
 * Format created_at with formatDate.
 *
 * Filters: role and account_status.
 * Search full_name and phone. There is no separate search column.
 * Paginate 20 rows with .range().
 *
 * Suspend / Reactivate (Client Component):
 * - Call supabase.rpc("active_shipment_count", { p_user }) first.
 *   It returns an integer: shipment_requests in 'confirmed', 'picked_up',
 *   or 'in_transit' where this user is customer_id or the accepted
 *   offer's carrier_id (UC-14, alt 5a).
 * - Show that count in a confirm dialog.
 * - Then call supabase.rpc("set_account_status", { p_user, p_status })
 *   with p_status 'suspended' or 'active'.
 * - Hide both actions when role = 'admin', and when id is the signed-in user.
 *   set_account_status also rejects changing your own status.
 *
 * Rules:
 * - Reads go in src/lib/queries/users.ts.
 * - Mutations only through supabase.rpc. Do not update account_status directly.
 * - Server Component for the rows. Client Component for filters, search, and the dialog.
 * - Add loading.tsx and error.tsx in this folder.
 * - Use the anon key only. RLS allows an admin to read every profile.
 */

import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { en } from "@/lib/i18n/en"

export default function UsersPage() {
  return (
    <>
      <PageHeader title={en.pages.users.title} description={en.pages.users.description} />
      <EmptyState title={en.shell.comingSoon} description={en.shell.comingSoonDescription} />
    </>
  )
}
