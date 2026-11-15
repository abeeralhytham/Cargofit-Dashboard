import Link from "next/link"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"

import { VehicleFilters } from "@/components/vehicles/vehicle-filters"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { buttonVariants } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatDate, formatDimensions, formatKg } from "@/lib/format"
import { en } from "@/lib/i18n/en"
import { isPreviewAllowed } from "@/lib/preview"
import {
  listVehicles,
  parseVehicleListFilters,
  vehiclesHref,
  vehiclesPageSize,
  type VehicleListResult,
} from "@/lib/queries/vehicles"
import { cn } from "@/lib/utils"

const empty = "—"

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

export default function VehiclesPage({
  searchParams,
}: {
  searchParams: Promise<{
    plate?: string | string[]
    page?: string | string[]
  }>
}) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">{en.shell.loading}</p>}>
      <VehiclesList searchParams={searchParams} />
    </Suspense>
  )
}

async function VehiclesList({
  searchParams,
}: {
  searchParams: Promise<{
    plate?: string | string[]
    page?: string | string[]
  }>
}) {
  await connection()

  const params = await searchParams
  const filters = parseVehicleListFilters({
    plate: first(params.plate),
    page: first(params.page),
  })
  const preview = isPreviewAllowed()

  const result: VehicleListResult = preview ? { rows: [], count: 0 } : await listVehicles(filters)

  const pages = Math.max(1, Math.ceil(result.count / vehiclesPageSize))
  if (filters.page > pages) redirect(vehiclesHref(filters, pages))

  const copy = en.pages.vehicles
  const filtered = Boolean(filters.plate)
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
          <VehicleFilters />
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
                <TableHead className={headClass}>{copy.columns.type}</TableHead>
                <TableHead className={headClass}>{copy.columns.plate}</TableHead>
                <TableHead className={headClass}>{copy.columns.cargo}</TableHead>
                <TableHead className={headClass}>{copy.columns.payload}</TableHead>
                <TableHead className={headClass}>{copy.columns.created}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className={cellClass}>{row.carrier_name || empty}</TableCell>
                  <TableCell className={cellClass}>{row.vehicle_type || empty}</TableCell>
                  <TableCell className={cellClass}>{row.plate_number || empty}</TableCell>
                  <TableCell className={cn(cellClass, "text-muted-foreground")}>
                    {formatDimensions(row.cargo_length_cm, row.cargo_width_cm, row.cargo_height_cm)}
                  </TableCell>
                  <TableCell className={cn(cellClass, "text-muted-foreground")}>
                    {formatKg(row.max_payload_kg)}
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
                  href={vehiclesHref(filters, filters.page - 1)}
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
                  href={vehiclesHref(filters, filters.page + 1)}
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
