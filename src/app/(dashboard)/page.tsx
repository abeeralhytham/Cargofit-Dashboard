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
 *
 * Approved addition: carriers awaiting license verification. No license column
 * is confirmed in this repo. Preview shows a labeled sample count. A connected
 * project shows Unavailable and does not query a license field.
 * Open and delivered link to /shipments?status=… because the Shipments TODO
 * documents one status filter. That page does not read the parameter yet.
 */

import Link from "next/link"
import { connection } from "next/server"
import { ArrowRightLeft, CircleCheck, Package, Route, ShieldCheck, Truck, UserRoundX, Users } from "lucide-react"

import { ShipmentsOverviewChart } from "@/components/overview/shipments-overview-chart"
import { ShipmentsStatusChart } from "@/components/overview/shipments-status-chart"
import { StatCard } from "@/components/overview/stat-card"
import { EmptyState } from "@/components/shared/empty-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { setOverviewDemo } from "@/app/(dashboard)/overview-demo-action"
import { formatDate, formatShipmentRef } from "@/lib/format"
import { en } from "@/lib/i18n/en"
import { isOverviewDemoActive, isOverviewDemoAvailable } from "@/lib/overview-demo"
import { isPreviewAllowed } from "@/lib/preview"
import { getDemoOverview, getOverviewStats, getPreviewOverview, type OverviewRequest } from "@/lib/queries/stats"
import { cn } from "cn"

const empty = "—"

export default async function OverviewPage() {
  const preview = isPreviewAllowed()
  const demoAvailable = isOverviewDemoAvailable() && !preview
  if (demoAvailable) await connection()
  const demo = demoAvailable && (await isOverviewDemoActive())
  const stats = preview ? getPreviewOverview() : demo ? getDemoOverview() : await getOverviewStats()
  const copy = en.pages.overview
  const headClass = "h-10 px-4 text-xs font-medium tracking-wide text-muted-foreground"
  const cellClass = "px-4 py-2.5 align-middle"

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{copy.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{copy.description}</p>
        </div>
        {demoAvailable ? <DemoSwitch demo={demo} /> : null}
      </div>
      {preview ? (
        <p className="mb-4 rounded-lg border bg-muted px-3 py-2 text-sm text-muted-foreground">
          {copy.previewNotice}
        </p>
      ) : null}
      {demo ? (
        <p className="mb-3 rounded-lg border border-[#102D35]/15 bg-[#D8FA57] px-3 py-1.5 text-sm font-medium text-[#102D35]">
          {copy.demoBanner}
        </p>
      ) : null}
      <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={copy.stats.customers}
          value={stats.customers}
          href={demo ? undefined : "/users?role=customer"}
          icon={Users}
          unavailableLabel={copy.unavailable}
        />
        <StatCard
          label={copy.stats.carriers}
          value={stats.carriers}
          href={demo ? undefined : "/users?role=carrier"}
          icon={Truck}
          unavailableLabel={copy.unavailable}
        />
        <StatCard
          label={copy.stats.pendingLicenses}
          value={stats.pendingLicenses}
          icon={ShieldCheck}
          unavailableLabel={copy.unavailable}
        />
        <StatCard
          label={copy.stats.suspended}
          value={stats.suspended}
          href={demo ? undefined : "/users?status=suspended"}
          icon={UserRoundX}
          tone="destructive"
          unavailableLabel={copy.unavailable}
        />
        <StatCard
          label={copy.stats.open}
          value={stats.openRequests}
          href={demo ? undefined : "/shipments?status=open"}
          icon={Package}
          unavailableLabel={copy.unavailable}
        />
        <StatCard
          label={copy.stats.inProgress}
          value={stats.inProgress}
          href={demo ? undefined : "/shipments"}
          icon={ArrowRightLeft}
          unavailableLabel={copy.unavailable}
        />
        <StatCard
          label={copy.stats.delivered}
          value={stats.delivered}
          href={demo ? undefined : "/shipments?status=delivered"}
          icon={CircleCheck}
          unavailableLabel={copy.unavailable}
        />
        <StatCard
          label={copy.stats.activeTrips}
          value={stats.activeTrips}
          href={demo ? undefined : "/trips"}
          icon={Route}
          unavailableLabel={copy.unavailable}
        />
      </div>
      <div className="mt-4 grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="min-w-0 self-start overflow-hidden rounded-xl bg-card text-card-foreground shadow-sm ring-1 ring-foreground/10">
        <div className="border-b px-4 py-4 md:px-5">
          <h2 className="text-base font-medium text-foreground">{copy.latestTitle}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{copy.latestDescription}</p>
        </div>
        {stats.requests.length === 0 ? (
          <div className="p-4 md:p-6">
            <EmptyState title={copy.emptyTitle} description={copy.emptyDescription} />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={headClass}>{copy.columns.route}</TableHead>
                <TableHead className={headClass}>{copy.columns.customer}</TableHead>
                <TableHead className={headClass}>{copy.columns.status}</TableHead>
                <TableHead className={headClass}>{copy.columns.created}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stats.requests.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className={cn(cellClass, "truncate")}>
                    {demo ? (
                      <span className="font-medium text-foreground">
                        <span className="tabular-nums">{formatShipmentRef(row.refNo)}</span>
                        <span className="mt-0.5 block font-normal text-muted-foreground">{routeLabel(row)}</span>
                      </span>
                    ) : (
                      <Link
                        href={`/shipments/${row.id}`}
                        className="font-medium text-foreground underline-offset-4 hover:underline"
                      >
                        <span className="tabular-nums">{formatShipmentRef(row.refNo)}</span>
                        <span className="mt-0.5 block font-normal text-muted-foreground">{routeLabel(row)}</span>
                      </Link>
                    )}
                  </TableCell>
                  <TableCell className={cn(cellClass, "truncate")}>{row.customerName || empty}</TableCell>
                  <TableCell className={cellClass}>
                    <StatusBadge group="request_status" value={row.status} />
                  </TableCell>
                  <TableCell className={cn(cellClass, "text-muted-foreground")}>
                    {formatDate(row.createdAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        </section>
        <div className="flex min-w-0 flex-col gap-4">
          <ShipmentsOverviewChart points={stats.trend} />
          <ShipmentsStatusChart counts={stats.byStatus} />
        </div>
      </div>
    </>
  )
}

function routeLabel(row: OverviewRequest) {
  return `${row.pickupCity || empty} → ${row.destinationCity || empty}`
}

function DemoSwitch({ demo }: { demo: boolean }) {
  const copy = en.pages.overview
  const live = setOverviewDemo.bind(null, false)
  const sample = setOverviewDemo.bind(null, true)

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div role="group" aria-label={copy.modeLabel} className="flex rounded-lg bg-[#E8F7F5] p-0.5">
        <form>
          <button
            type="submit"
            formAction={live}
            aria-pressed={!demo}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-medium text-[#102D35] focus-visible:ring-2 focus-visible:ring-[#102D35] focus-visible:outline-none",
              !demo && "bg-[#102D35] text-[#E8F7F5]",
            )}
          >
            {copy.liveMode}
          </button>
        </form>
        <form>
          <button
            type="submit"
            formAction={sample}
            aria-pressed={demo}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-medium text-[#102D35] focus-visible:ring-2 focus-visible:ring-[#102D35] focus-visible:outline-none",
              demo && "bg-[#102D35] text-[#E8F7F5]",
            )}
          >
            {copy.demoMode}
          </button>
        </form>
      </div>
    </div>
  )
}
