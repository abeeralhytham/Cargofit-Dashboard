import Link from "next/link"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"

import { ShipmentFilters } from "@/components/shipments/shipment-filters"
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
import { formatDate, formatShipmentRef } from "@/lib/format"
import { en } from "@/lib/i18n/en"
import { isPreviewAllowed } from "@/lib/preview"
import {
  listShipments,
  parseShipmentListFilters,
  shipmentsHref,
  shipmentsPageSize,
  type ShipmentListResult,
} from "@/lib/queries/shipments"
import { cn } from "@/lib/utils"

const empty = "—"

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

export default function ShipmentsPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string | string[]
    from?: string | string[]
    to?: string | string[]
    city?: string | string[]
    page?: string | string[]
  }>
}) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">{en.shell.loading}</p>}>
      <ShipmentsList searchParams={searchParams} />
    </Suspense>
  )
}

async function ShipmentsList({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string | string[]
    from?: string | string[]
    to?: string | string[]
    city?: string | string[]
    page?: string | string[]
  }>
}) {
  await connection()

  const params = await searchParams
  const filters = parseShipmentListFilters({
    status: first(params.status),
    from: first(params.from),
    to: first(params.to),
    city: first(params.city),
    page: first(params.page),
  })
  const preview = isPreviewAllowed()

  const result: ShipmentListResult = preview
    ? { rows: [], count: 0 }
    : await listShipments(filters)

  const pages = Math.max(1, Math.ceil(result.count / shipmentsPageSize))
  if (filters.page > pages) redirect(shipmentsHref(filters, pages))

  const copy = en.pages.shipments
  const filtered = Boolean(filters.status || filters.from || filters.to || filters.city)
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
          <ShipmentFilters />
        </div>
        {result.rows.length === 0 ? (
          <div className="p-4 md:p-6">
            <EmptyState
              title={copy.emptyTitle}
              description={filtered ? copy.emptyFilteredDescription : copy.emptyDescription}
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={headClass}>{copy.columns.route}</TableHead>
                <TableHead className={headClass}>{copy.columns.customer}</TableHead>
                <TableHead className={headClass}>{copy.columns.preferredPickup}</TableHead>
                <TableHead className={headClass}>{copy.columns.status}</TableHead>
                <TableHead className={headClass}>{copy.columns.created}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className={cellClass}>
                    <Link
                      href={`/shipments/${row.id}`}
                      className="font-medium text-foreground underline-offset-4 hover:underline"
                    >
                      <span className="tabular-nums">{formatShipmentRef(row.ref_no)}</span>
                      <span className="mt-0.5 block font-normal text-muted-foreground">
                        {row.pickup_city} → {row.destination_city}
                      </span>
                    </Link>
                  </TableCell>
                  <TableCell className={cellClass}>{row.customer_name || empty}</TableCell>
                  <TableCell className={cn(cellClass, "text-muted-foreground")}>
                    {formatDate(row.preferred_pickup_date)}
                  </TableCell>
                  <TableCell className={cellClass}>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge group="request_status" value={row.status} />
                      {row.late_cancellation ? (
                        <Badge variant="outline">{copy.lateCancellation}</Badge>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className={cn(cellClass, "text-muted-foreground")}>
                    {formatDate(row.created_at)}
                  </TableCell>
                </TableRow>
              ))}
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
                  href={shipmentsHref(filters, filters.page - 1)}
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
                  href={shipmentsHref(filters, filters.page + 1)}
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
