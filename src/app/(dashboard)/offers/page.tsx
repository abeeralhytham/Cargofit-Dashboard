import Link from "next/link"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"

import { OfferFilters } from "@/components/offers/offer-filters"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { StatusBadge } from "@/components/shared/status-badge"
import { buttonVariants } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatDate, formatSAR, formatShipmentRef } from "@/lib/format"
import { en } from "@/lib/i18n/en"
import { isPreviewAllowed } from "@/lib/preview"
import {
  listOffers,
  offersHref,
  offersPageSize,
  parseOfferListFilters,
  type OfferListResult,
} from "@/lib/queries/offers"
import { cn } from "@/lib/utils"

const empty = "—"

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

function route(origin: string, destination: string) {
  if (!origin && !destination) return empty
  return `${origin || empty} → ${destination || empty}`
}

export default function OffersPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string | string[]
    page?: string | string[]
  }>
}) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">{en.shell.loading}</p>}>
      <OffersList searchParams={searchParams} />
    </Suspense>
  )
}

async function OffersList({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string | string[]
    page?: string | string[]
  }>
}) {
  await connection()

  const params = await searchParams
  const filters = parseOfferListFilters({
    status: first(params.status),
    page: first(params.page),
  })
  const preview = isPreviewAllowed()

  const result: OfferListResult = preview ? { rows: [], count: 0 } : await listOffers(filters)

  const pages = Math.max(1, Math.ceil(result.count / offersPageSize))
  if (filters.page > pages) redirect(offersHref(filters, pages))

  const copy = en.pages.offers
  const filtered = Boolean(filters.status)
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
          <OfferFilters />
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
                <TableHead className={headClass}>{copy.columns.shipment}</TableHead>
                <TableHead className={headClass}>{copy.columns.carrier}</TableHead>
                <TableHead className={headClass}>{copy.columns.trip}</TableHead>
                <TableHead className={headClass}>{copy.columns.price}</TableHead>
                <TableHead className={headClass}>{copy.columns.proposedPickup}</TableHead>
                <TableHead className={headClass}>{copy.columns.status}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className={cellClass}>
                    <Link
                      href={`/shipments/${row.request_id}`}
                      className="font-medium text-foreground underline-offset-4 hover:underline"
                    >
                      <span className="tabular-nums">{formatShipmentRef(row.ref_no)}</span>
                      <span className="mt-0.5 block font-normal text-muted-foreground">
                        {route(row.pickup_city, row.destination_city)}
                      </span>
                    </Link>
                  </TableCell>
                  <TableCell className={cellClass}>{row.carrier_name || empty}</TableCell>
                  <TableCell className={cellClass}>{route(row.trip_origin, row.trip_destination)}</TableCell>
                  <TableCell className={cellClass}>{formatSAR(row.price_sar)}</TableCell>
                  <TableCell className={cn(cellClass, "text-muted-foreground")}>
                    {formatDate(row.proposed_pickup_at)}
                  </TableCell>
                  <TableCell className={cellClass}>
                    <StatusBadge group="offer_status" value={row.status} />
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
                  href={offersHref(filters, filters.page - 1)}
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
                  href={offersHref(filters, filters.page + 1)}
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
