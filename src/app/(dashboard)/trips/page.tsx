import Link from "next/link"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"

import { CapacityBar } from "@/components/trips/capacity-bar"
import { TripFilters } from "@/components/trips/trip-filters"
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
import { VolumeText } from "@/components/shared/volume"
import { formatDate, formatKg } from "@/lib/format"
import { en } from "@/lib/i18n/en"
import { isPreviewAllowed } from "@/lib/preview"
import {
  listTrips,
  parseTripListFilters,
  tripsHref,
  tripsPageSize,
  type TripListResult,
} from "@/lib/queries/trips"
import { cn } from "@/lib/utils"

const empty = "—"

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

export default function TripsPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string | string[]
    page?: string | string[]
  }>
}) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">{en.shell.loading}</p>}>
      <TripsList searchParams={searchParams} />
    </Suspense>
  )
}

async function TripsList({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string | string[]
    page?: string | string[]
  }>
}) {
  await connection()

  const params = await searchParams
  const filters = parseTripListFilters({
    status: first(params.status),
    page: first(params.page),
  })
  const preview = isPreviewAllowed()

  const result: TripListResult = preview ? { rows: [], count: 0 } : await listTrips(filters)

  const pages = Math.max(1, Math.ceil(result.count / tripsPageSize))
  if (filters.page > pages) redirect(tripsHref(filters, pages))

  const copy = en.pages.trips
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
          <TripFilters />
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
                <TableHead className={headClass}>{copy.columns.carrier}</TableHead>
                <TableHead className={headClass}>{copy.columns.plate}</TableHead>
                <TableHead className={headClass}>{copy.columns.route}</TableHead>
                <TableHead className={headClass}>{copy.columns.schedule}</TableHead>
                <TableHead className={headClass}>{copy.columns.availableWeight}</TableHead>
                <TableHead className={headClass}>{copy.columns.availableVolume}</TableHead>
                <TableHead className={headClass}>{copy.columns.originRadius}</TableHead>
                <TableHead className={headClass}>{copy.columns.destinationRadius}</TableHead>
                <TableHead className={headClass}>{copy.columns.status}</TableHead>
                <TableHead className={headClass}>{copy.columns.capacity}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className={cellClass}>{row.carrier_name || empty}</TableCell>
                  <TableCell className={cellClass}>{row.plate_number || empty}</TableCell>
                  <TableCell className={cellClass}>
                    <Link
                      href={`/trips/${row.id}`}
                      className="font-medium text-foreground underline-offset-4 hover:underline"
                    >
                      {row.origin_city} → {row.destination_city}
                    </Link>
                  </TableCell>
                  <TableCell className={cn(cellClass, "text-muted-foreground")}>
                    {formatDate(row.departure_date)} → {formatDate(row.arrival_date)}
                  </TableCell>
                  <TableCell className={cn(cellClass, "text-muted-foreground")}>
                    {formatKg(row.available_weight_kg)}
                  </TableCell>
                  <TableCell className={cn(cellClass, "text-muted-foreground")}>
                    <VolumeText value={row.available_volume_m3} />
                  </TableCell>
                  <TableCell className={cn(cellClass, "text-muted-foreground")}>
                    {row.origin_radius_km} km
                  </TableCell>
                  <TableCell className={cn(cellClass, "text-muted-foreground")}>
                    {row.destination_radius_km} km
                  </TableCell>
                  <TableCell className={cellClass}>
                    <StatusBadge group="trip_status" value={row.status} />
                  </TableCell>
                  <TableCell className={cellClass}>
                    <CapacityBar axis={row.capacity.volume} kind="volume" compact />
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
                  href={tripsHref(filters, filters.page - 1)}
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
                  href={tripsHref(filters, filters.page + 1)}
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
