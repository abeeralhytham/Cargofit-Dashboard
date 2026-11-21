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

import Link from "next/link"
import { redirect } from "next/navigation"

import { AccountStatusDialog } from "@/components/users/account-status-dialog"
import { UserFilters } from "@/components/users/user-filters"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { StatusBadge } from "@/components/shared/status-badge"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatDate } from "@/lib/format"
import { en } from "@/lib/i18n/en"
import { isPreviewAllowed } from "@/lib/preview"
import {
  isPendingLicence,
  listPreviewProfiles,
  listProfiles,
  parseProfileListFilters,
  previewCurrentUserId,
  usersPageSize,
  type ProfileListFilters,
  type ProfileListResult,
} from "@/lib/queries/users"
import { getAdminUser } from "@/lib/supabase/auth"
import { cn } from "@/lib/utils"

const empty = "—"

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

function usersHref(filters: ProfileListFilters, page: number) {
  const search = new URLSearchParams()
  if (filters.role) search.set("role", filters.role)
  if (filters.accountStatus) search.set("status", filters.accountStatus)
  if (filters.pendingLicence) search.set("licence", "pending")
  if (filters.search) search.set("q", filters.search)
  if (page > 1) search.set("page", String(page))
  const qs = search.toString()
  return qs ? `/users?${qs}` : "/users"
}

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{
    role?: string | string[]
    status?: string | string[]
    licence?: string | string[]
    q?: string | string[]
    page?: string | string[]
  }>
}) {
  const params = await searchParams
  const filters = parseProfileListFilters({
    role: first(params.role),
    status: first(params.status),
    licence: first(params.licence),
    q: first(params.q),
    page: first(params.page),
  })
  const preview = isPreviewAllowed()

  let result: ProfileListResult
  let currentUserId: string | null
  let activeShipments: Record<string, number> = {}

  if (preview) {
    const previewResult = listPreviewProfiles(filters)
    result = previewResult
    activeShipments = previewResult.activeShipments
    currentUserId = previewCurrentUserId
  } else {
    const [listed, admin] = await Promise.all([listProfiles(filters), getAdminUser()])
    result = listed
    currentUserId = admin.user?.id ?? null
  }

  const pages = Math.max(1, Math.ceil(result.count / usersPageSize))
  if (filters.page > pages) redirect(usersHref(filters, pages))
  const copy = en.pages.users
  const headClass = "h-11 px-4 text-xs font-medium tracking-wide text-muted-foreground"
  const cellClass = "px-4 py-3"

  return (
    <>
      <PageHeader title={copy.title} description={copy.description} />
      {preview ? (
        <p className="mb-4 rounded-lg border bg-muted px-3 py-2 text-sm text-muted-foreground">
          {copy.previewNotice}
        </p>
      ) : null}
      <section className="overflow-hidden rounded-xl bg-card text-card-foreground shadow-sm ring-1 ring-foreground/10">
        <div className="border-b px-4 py-4 md:px-5">
          <UserFilters />
        </div>
        {result.rows.length === 0 ? (
          <div className="p-4 md:p-6">
            <EmptyState title={copy.emptyTitle} description={copy.emptyDescription} />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={headClass}>{copy.columns.name}</TableHead>
                <TableHead className={headClass}>{copy.columns.phone}</TableHead>
                <TableHead className={headClass}>{copy.columns.role}</TableHead>
                <TableHead className={headClass}>{copy.columns.accountStatus}</TableHead>
                <TableHead className={headClass}>{copy.columns.created}</TableHead>
                <TableHead className={cn(headClass, "text-right")}>{copy.columns.actions}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.rows.map((row) => {
                const canChange = row.role !== "admin" && row.id !== currentUserId
                return (
                  <TableRow key={row.id}>
                    <TableCell className={cellClass}>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/users/${row.id}`}
                          className="font-medium text-foreground underline-offset-4 hover:underline"
                        >
                          {row.full_name || empty}
                        </Link>
                        {isPendingLicence(row) ? (
                          <Badge variant="outline">{copy.pendingLicence}</Badge>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className={cn(cellClass, "text-muted-foreground")}>
                      {row.phone || empty}
                    </TableCell>
                    <TableCell className={cellClass}>
                      <StatusBadge group="user_role" value={row.role} />
                    </TableCell>
                    <TableCell className={cellClass}>
                      <StatusBadge group="account_status" value={row.account_status} />
                    </TableCell>
                    <TableCell className={cn(cellClass, "text-muted-foreground")}>
                      {formatDate(row.created_at)}
                    </TableCell>
                    <TableCell className={cn(cellClass, "text-right")}>
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <Link
                          href={`/users/${row.id}`}
                          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                        >
                          {copy.viewDetails}
                        </Link>
                        {canChange ? (
                          <AccountStatusDialog
                            userId={row.id}
                            fullName={row.full_name || empty}
                            accountStatus={row.account_status}
                            preview={preview}
                            previewActiveShipmentCount={activeShipments[row.id] ?? 0}
                          />
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
        {result.count > 0 ? (
          <div className="flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between md:px-5">
            <p className="text-sm text-muted-foreground">
              {copy.page} {filters.page} {copy.of} {pages}
            </p>
            <div className="flex gap-2">
              {filters.page > 1 ? (
                <Link
                  href={usersHref(filters, filters.page - 1)}
                  className={cn(buttonVariants({ variant: "outline" }))}
                >
                  {copy.previous}
                </Link>
              ) : (
                <span className={cn(buttonVariants({ variant: "outline" }), "pointer-events-none opacity-50")}>
                  {copy.previous}
                </span>
              )}
              {filters.page < pages ? (
                <Link
                  href={usersHref(filters, filters.page + 1)}
                  className={cn(buttonVariants({ variant: "outline" }))}
                >
                  {copy.next}
                </Link>
              ) : (
                <span className={cn(buttonVariants({ variant: "outline" }), "pointer-events-none opacity-50")}>
                  {copy.next}
                </span>
              )}
            </div>
          </div>
        ) : null}
      </section>
    </>
  )
}
