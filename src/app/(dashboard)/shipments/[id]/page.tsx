import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense, type ReactNode } from "react"

import { CancelShipmentDialog } from "@/components/shipments/cancel-shipment-dialog"
import { RemoveCarrierDialog } from "@/components/shipments/remove-carrier-dialog"
import { UpdateStatusDialog } from "@/components/shipments/update-status-dialog"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { StatusBadge } from "@/components/shared/status-badge"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatDate, formatDimensions, formatKg, formatSAR, formatShipmentRef, formatVolume } from "@/lib/format"
import { en } from "@/lib/i18n/en"
import { isPreviewAllowed } from "@/lib/preview"
import { getShipment, type ShipmentDetail } from "@/lib/queries/shipments"
import { cn } from "@/lib/utils"

const empty = "—"

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
}

function coordinates(lat: number | null, lng: number | null) {
  if (lat == null || lng == null) return empty
  return `${lat}, ${lng}`
}

export default function ShipmentDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">{en.shell.loading}</p>}>
      <ShipmentDetails params={params} />
    </Suspense>
  )
}

async function ShipmentDetails({ params }: { params: Promise<{ id: string }> }) {
  await connection()
  const { id } = await params
  const copy = en.pages.shipmentDetails

  if (isPreviewAllowed()) {
    return (
      <>
        <PageHeader title={copy.title} description={copy.description} />
        <p className="mb-4 rounded-lg border bg-muted px-3 py-2 text-sm text-muted-foreground">
          {copy.previewNotice}
        </p>
        <EmptyState title={en.pages.shipments.emptyTitle} description={copy.previewNotice} />
      </>
    )
  }

  if (!isUuid(id)) notFound()
  const shipment = await getShipment(id)
  if (!shipment) notFound()

  return <ShipmentView shipment={shipment} />
}

function ShipmentView({ shipment }: { shipment: ShipmentDetail }) {
  const copy = en.pages.shipmentDetails
  const headClass = "h-11 px-4 text-xs font-medium tracking-wide text-muted-foreground"
  const cellClass = "px-4 py-3"
  return (
    <>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium tabular-nums">{formatShipmentRef(shipment.ref_no)}</p>
          <h1 className="text-2xl font-semibold tracking-tight">
            {shipment.pickup_city} → {shipment.destination_city}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {copy.customer}: {shipment.customer_name || empty}
            {" · "}
            {copy.phone}: {shipment.customer_phone || empty}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {copy.created} {formatDate(shipment.created_at)}
            {" · "}
            {copy.updated} {formatDate(shipment.updated_at)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {shipment.status === "confirmed" ||
          shipment.status === "picked_up" ||
          shipment.status === "in_transit" ? (
            <UpdateStatusDialog requestId={shipment.id} status={shipment.status} />
          ) : null}
          {shipment.status === "confirmed" ? <RemoveCarrierDialog requestId={shipment.id} /> : null}
          {shipment.status === "open" ||
          shipment.status === "offered" ||
          shipment.status === "confirmed" ? (
            <CancelShipmentDialog requestId={shipment.id} status={shipment.status} />
          ) : null}
          <StatusBadge group="request_status" value={shipment.status} />
          {shipment.late_cancellation ? (
            <Badge variant="outline">{copy.lateCancellation}</Badge>
          ) : null}
        </div>
      </div>

      <Section title={copy.addresses}>
        <dl className="grid gap-6 sm:grid-cols-2">
          <Address
            label={copy.pickup}
            address={shipment.pickup_address}
            city={shipment.pickup_city}
            coordinatesLabel={copy.coordinates}
            coordinates={coordinates(shipment.pickup_lat, shipment.pickup_lng)}
          />
          <Address
            label={copy.destination}
            address={shipment.destination_address}
            city={shipment.destination_city}
            coordinatesLabel={copy.coordinates}
            coordinates={coordinates(shipment.destination_lat, shipment.destination_lng)}
          />
          <Fact label={copy.preferredPickup} value={formatDate(shipment.preferred_pickup_date)} />
          <Fact
            label={copy.transportDocument}
            value={shipment.transport_document_no || copy.notSet}
          />
        </dl>
      </Section>

      <Section title={copy.packages} flush>
        {shipment.packages.length === 0 ? (
          <p className="px-4 py-6 text-sm text-muted-foreground md:px-5">{copy.noPackages}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={headClass}>{copy.packageColumns.description}</TableHead>
                <TableHead className={headClass}>{copy.packageColumns.dimensions}</TableHead>
                <TableHead className={headClass}>{copy.packageColumns.weight}</TableHead>
                <TableHead className={headClass}>{copy.packageColumns.quantity}</TableHead>
                <TableHead className={headClass}>{copy.packageColumns.source}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shipment.packages.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className={cellClass}>{item.description || empty}</TableCell>
                  <TableCell className={cn(cellClass, "text-muted-foreground")}>
                    {formatDimensions(item.length_cm, item.width_cm, item.height_cm)}
                  </TableCell>
                  <TableCell className={cn(cellClass, "text-muted-foreground")}>
                    {formatKg(item.weight_kg)}
                  </TableCell>
                  <TableCell className={cellClass}>{item.quantity}</TableCell>
                  <TableCell className={cellClass}>
                    <StatusBadge group="dimension_source" value={item.dimension_source} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <div className="border-t px-4 py-4 md:px-5">
          <p className="mb-3 text-xs font-medium tracking-wide text-muted-foreground">{copy.totals}</p>
          <dl className="grid gap-4 sm:grid-cols-3">
          <Fact label={copy.count} value={String(shipment.totals.count)} />
          <Fact label={copy.totalWeight} value={formatKg(shipment.totals.weightKg)} />
          <Fact label={copy.totalVolume} value={<CubicVolume value={shipment.totals.volumeM3} />} />
          </dl>
        </div>
      </Section>

      <Section title={copy.offers} flush>
        {shipment.offers.length === 0 ? (
          <p className="px-4 py-6 text-sm text-muted-foreground md:px-5">{copy.noOffers}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={headClass}>{copy.offerColumns.carrier}</TableHead>
                <TableHead className={headClass}>{copy.offerColumns.vehicle}</TableHead>
                <TableHead className={headClass}>{copy.offerColumns.trip}</TableHead>
                <TableHead className={headClass}>{copy.offerColumns.departure}</TableHead>
                <TableHead className={headClass}>{copy.offerColumns.price}</TableHead>
                <TableHead className={headClass}>{copy.offerColumns.proposedPickup}</TableHead>
                <TableHead className={headClass}>{copy.offerColumns.status}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shipment.offers.map((offer) => (
                <TableRow key={offer.id} className={cn(offer.accepted && "bg-muted/70")}>
                  <TableCell className={cellClass}>{offer.carrier_name || empty}</TableCell>
                  <TableCell className={cellClass}>{offer.vehicle_type || empty}</TableCell>
                  <TableCell className={cellClass}>
                    {offer.trip_origin && offer.trip_destination
                      ? `${offer.trip_origin} → ${offer.trip_destination}`
                      : empty}
                  </TableCell>
                  <TableCell className={cn(cellClass, "text-muted-foreground")}>
                    {formatDate(offer.departure_date)}
                  </TableCell>
                  <TableCell className={cellClass}>{formatSAR(offer.price_sar)}</TableCell>
                  <TableCell className={cn(cellClass, "text-muted-foreground")}>
                    {formatDate(offer.proposed_pickup_at)}
                  </TableCell>
                  <TableCell className={cellClass}>
                    <StatusBadge group="offer_status" value={offer.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>

      <Section title={copy.history}>
        {shipment.history.length === 0 ? (
          <p className="text-sm text-muted-foreground">{copy.noHistory}</p>
        ) : (
          <ol className="space-y-4">
            {shipment.history.map((entry) => (
              <li key={entry.id} className="border-l-2 border-border pl-4">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge group="request_status" value={entry.status} />
                  <span className="text-sm text-muted-foreground">{formatDate(entry.changed_at)}</span>
                </div>
                <p className="mt-2 text-sm">
                  <span className="text-muted-foreground">{copy.changedBy}: </span>
                  {entry.changed_by_name || empty}
                </p>
                <p className="mt-1 text-sm">
                  <span className="text-muted-foreground">{copy.note}: </span>
                  {entry.note || empty}
                </p>
              </li>
            ))}
          </ol>
        )}
      </Section>

      {shipment.status === "cancelled" ? (
        <Section title={copy.cancellation}>
          <dl className="grid gap-4 sm:grid-cols-3">
            <Fact label={copy.reason} value={shipment.cancel_reason || empty} />
            <Fact label={copy.cancelledBy} value={shipment.cancelled_by_name || empty} />
            <Fact
              label={copy.lateCancellation}
              value={shipment.late_cancellation ? copy.yes : copy.no}
            />
          </dl>
        </Section>
      ) : null}
    </>
  )
}

function Section({
  title,
  children,
  flush = false,
}: {
  title: string
  children: ReactNode
  flush?: boolean
}) {
  return (
    <section className="mb-6 overflow-hidden rounded-xl bg-card text-card-foreground shadow-sm ring-1 ring-foreground/10">
      <h2 className="border-b px-4 py-3 text-sm font-medium md:px-5">{title}</h2>
      <div className={flush ? undefined : "p-4 md:p-5"}>{children}</div>
    </section>
  )
}

function Address({
  label,
  address,
  city,
  coordinatesLabel,
  coordinates,
}: {
  label: string
  address: string
  city: string
  coordinatesLabel: string
  coordinates: string
}) {
  return (
    <div>
      <dt className="text-xs font-medium tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm">{address}</dd>
      <dd className="text-sm">{city}</dd>
      <dd className="mt-2 text-sm text-muted-foreground">
        {coordinatesLabel}: {coordinates}
      </dd>
    </div>
  )
}

function Fact({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm">{value}</dd>
    </div>
  )
}

/** formatVolume ends in m³. The brand font has no superscript 3, so draw the 3 as a superscript. */
function CubicVolume({ value }: { value: number }) {
  const text = formatVolume(value)
  const mark = "\u00B3"
  const at = text.lastIndexOf(mark)
  if (at === -1) return text
  return (
    <>
      {text.slice(0, at)}
      <sup>3</sup>
    </>
  )
}
