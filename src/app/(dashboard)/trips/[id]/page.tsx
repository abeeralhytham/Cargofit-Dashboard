import Link from "next/link"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense, type ReactNode } from "react"

import { CapacityBar, formatCapacityShare } from "@/components/trips/capacity-bar"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { StatusBadge } from "@/components/shared/status-badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { VolumeText } from "@/components/shared/volume"
import { formatDate, formatDimensions, formatKg, formatSAR, formatShipmentRef } from "@/lib/format"
import { en } from "@/lib/i18n/en"
import { isPreviewAllowed } from "@/lib/preview"
import { getTrip, type TripDetail } from "@/lib/queries/trips"
import { cn } from "@/lib/utils"

const empty = "—"

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
}

export default function TripDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">{en.shell.loading}</p>}>
      <TripDetails params={params} />
    </Suspense>
  )
}

async function TripDetails({ params }: { params: Promise<{ id: string }> }) {
  await connection()
  const { id } = await params
  const copy = en.pages.tripDetails

  if (isPreviewAllowed()) {
    return (
      <>
        <PageHeader title={copy.title} description={copy.description} />
        <p className="mb-4 rounded-lg border bg-muted px-3 py-2 text-sm text-muted-foreground">
          {copy.previewNotice}
        </p>
        <EmptyState title={en.pages.trips.emptyTitle} description={copy.previewNotice} />
      </>
    )
  }

  if (!isUuid(id)) notFound()
  const trip = await getTrip(id)
  if (!trip) notFound()

  return <TripView trip={trip} />
}

function TripView({ trip }: { trip: TripDetail }) {
  const copy = en.pages.tripDetails
  const headClass = "h-11 px-4 text-xs font-medium tracking-wide text-muted-foreground"
  const cellClass = "px-4 py-3"

  return (
    <>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {trip.origin_city} → {trip.destination_city}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {copy.carrier}: {trip.carrier_name || empty}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {copy.created} {formatDate(trip.created_at)}
          </p>
        </div>
        <StatusBadge group="trip_status" value={trip.status} />
      </div>

      <Section title={copy.trip}>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Fact label={copy.route} value={`${trip.origin_city} → ${trip.destination_city}`} />
          <Fact label={copy.departure} value={formatDate(trip.departure_date)} />
          <Fact label={copy.arrival} value={formatDate(trip.arrival_date)} />
          <Fact label={copy.availableWeight} value={formatKg(trip.available_weight_kg)} />
          <Fact label={copy.availableVolume} value={<VolumeText value={trip.available_volume_m3} />} />
          <Fact label={copy.originRadius} value={`${trip.origin_radius_km} km`} />
          <Fact label={copy.destinationRadius} value={`${trip.destination_radius_km} km`} />
        </dl>
      </Section>

      <Section title={copy.vehicle}>
        {trip.vehicle ? (
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Fact label={copy.plate} value={trip.vehicle.plate_number || empty} />
            <Fact label={copy.vehicleType} value={trip.vehicle.vehicle_type || empty} />
            <Fact
              label={copy.cargoSize}
              value={formatDimensions(
                trip.vehicle.cargo_length_cm,
                trip.vehicle.cargo_width_cm,
                trip.vehicle.cargo_height_cm,
              )}
            />
            <Fact label={copy.maxPayload} value={formatKg(trip.vehicle.max_payload_kg)} />
          </dl>
        ) : (
          <p className="text-sm text-muted-foreground">{empty}</p>
        )}
      </Section>

      <Section title={copy.capacity}>
        <div className="flex flex-col gap-5">
          <CapacityBar axis={trip.capacity.volume} kind="volume" />
          <CapacityBar axis={trip.capacity.weight} kind="weight" />
          <p className="text-sm">
            {copy.cargofitFilled.replace(
              "{percent}",
              formatCapacityShare(trip.capacity.volume.cargofitShare),
            )}
          </p>
        </div>
      </Section>

      <Section title={copy.shipments} flush>
        {trip.shipments.length === 0 ? (
          <p className="px-4 py-6 text-sm text-muted-foreground md:px-5">{copy.noShipments}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={headClass}>{copy.shipmentColumns.route}</TableHead>
                <TableHead className={headClass}>{copy.shipmentColumns.customer}</TableHead>
                <TableHead className={headClass}>{copy.shipmentColumns.status}</TableHead>
                <TableHead className={headClass}>{copy.shipmentColumns.volume}</TableHead>
                <TableHead className={headClass}>{copy.shipmentColumns.weight}</TableHead>
                <TableHead className={headClass}>{copy.shipmentColumns.share}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {trip.shipments.map((shipment) => (
                <TableRow key={shipment.offer_id}>
                  <TableCell className={cellClass}>
                    <Link
                      href={`/shipments/${shipment.request_id}`}
                      className="font-medium text-foreground underline-offset-4 hover:underline"
                    >
                      <span className="tabular-nums">{formatShipmentRef(shipment.ref_no)}</span>
                      <span className="mt-0.5 block font-normal text-muted-foreground">
                        {shipment.pickup_city} → {shipment.destination_city}
                      </span>
                    </Link>
                  </TableCell>
                  <TableCell className={cellClass}>{shipment.customer_name || empty}</TableCell>
                  <TableCell className={cellClass}>
                    <StatusBadge group="request_status" value={shipment.request_status} />
                  </TableCell>
                  <TableCell className={cn(cellClass, "text-muted-foreground")}>
                    <VolumeText value={shipment.volumeM3} />
                  </TableCell>
                  <TableCell className={cn(cellClass, "text-muted-foreground")}>
                    {formatKg(shipment.weightKg)}
                  </TableCell>
                  <TableCell className={cellClass}>
                    {copy.shipmentColumns.volume}{" "}
                    {formatCapacityShare(
                      trip.capacity.volume.capacity > 0
                        ? shipment.volumeM3 / trip.capacity.volume.capacity
                        : 0,
                    )}
                    {" · "}
                    {copy.shipmentColumns.weight}{" "}
                    {formatCapacityShare(
                      trip.capacity.weight.capacity > 0
                        ? shipment.weightKg / trip.capacity.weight.capacity
                        : 0,
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>

      <Section title={copy.otherOffers} flush>
        {trip.otherOffers.length === 0 ? (
          <p className="px-4 py-6 text-sm text-muted-foreground md:px-5">{copy.noOtherOffers}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={headClass}>{copy.offerColumns.route}</TableHead>
                <TableHead className={headClass}>{copy.offerColumns.price}</TableHead>
                <TableHead className={headClass}>{copy.offerColumns.status}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {trip.otherOffers.map((offer) => (
                <TableRow key={offer.id}>
                  <TableCell className={cellClass}>
                    {offer.request_id ? (
                      <Link
                        href={`/shipments/${offer.request_id}`}
                        className="font-medium text-foreground underline-offset-4 hover:underline"
                      >
                        <span className="tabular-nums">{formatShipmentRef(offer.ref_no)}</span>
                        <span className="mt-0.5 block font-normal text-muted-foreground">
                          {offer.pickup_city || empty} → {offer.destination_city || empty}
                        </span>
                      </Link>
                    ) : (
                      <span>
                        <span className="tabular-nums">{formatShipmentRef(offer.ref_no)}</span>
                        <span className="mt-0.5 block text-muted-foreground">
                          {offer.pickup_city || empty} → {offer.destination_city || empty}
                        </span>
                      </span>
                    )}
                  </TableCell>
                  <TableCell className={cellClass}>{formatSAR(offer.price_sar)}</TableCell>
                  <TableCell className={cellClass}>
                    <StatusBadge group="offer_status" value={offer.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>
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

function Fact({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm">{value}</dd>
    </div>
  )
}
