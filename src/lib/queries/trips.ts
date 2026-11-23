/**
 * Trip reads.
 *
 * Teammates: put read-only queries for public.trips here.
 * Paginate lists with .range() — 20 rows per page.
 */

import { measurePackages, tripCapacity, type CapacityShipment, type TripCapacity } from "@/lib/capacity"
import { createClient } from "@/lib/supabase/server"
import type { Database } from "@/types/database.types"

type TripRow = Database["public"]["Tables"]["trips"]["Row"]
type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"]
type VehicleRow = Database["public"]["Tables"]["vehicles"]["Row"]
type OfferRow = Database["public"]["Tables"]["offers"]["Row"]
type RequestRow = Database["public"]["Tables"]["shipment_requests"]["Row"]

export const tripsPageSize = 20

export const tripStatuses = ["active", "completed", "cancelled"] as const satisfies readonly Database["public"]["Enums"]["trip_status"][]

export type TripStatus = (typeof tripStatuses)[number]

export type TripListFilters = {
  status?: TripStatus
  page: number
}

export type TripListRow = Pick<
  TripRow,
  | "id"
  | "origin_city"
  | "destination_city"
  | "departure_date"
  | "arrival_date"
  | "available_weight_kg"
  | "available_volume_m3"
  | "origin_radius_km"
  | "destination_radius_km"
  | "status"
> & {
  carrier_name: ProfileRow["full_name"]
  plate_number: VehicleRow["plate_number"]
  capacity: TripCapacity
}

export type TripListResult = {
  rows: TripListRow[]
  count: number
}

export type TripShipment = {
  offer_id: OfferRow["id"]
  request_id: RequestRow["id"]
  ref_no: RequestRow["ref_no"]
  pickup_city: RequestRow["pickup_city"]
  destination_city: RequestRow["destination_city"]
  customer_name: ProfileRow["full_name"]
  request_status: RequestRow["status"]
  volumeM3: number
  weightKg: number
}

export type TripOtherOffer = {
  id: OfferRow["id"]
  request_id: RequestRow["id"]
  ref_no: RequestRow["ref_no"] | null
  pickup_city: RequestRow["pickup_city"]
  destination_city: RequestRow["destination_city"]
  price_sar: OfferRow["price_sar"]
  status: OfferRow["status"]
}

export type TripDetail = Pick<
  TripRow,
  | "id"
  | "origin_city"
  | "destination_city"
  | "departure_date"
  | "arrival_date"
  | "available_weight_kg"
  | "available_volume_m3"
  | "origin_radius_km"
  | "destination_radius_km"
  | "status"
  | "created_at"
> & {
  carrier_name: ProfileRow["full_name"]
  vehicle: Pick<
    VehicleRow,
    "plate_number" | "vehicle_type" | "cargo_length_cm" | "cargo_width_cm" | "cargo_height_cm" | "max_payload_kg"
  > | null
  shipments: TripShipment[]
  otherOffers: TripOtherOffer[]
  capacity: TripCapacity
}

const tripListSelect =
  "id, origin_city, destination_city, departure_date, arrival_date, available_weight_kg, available_volume_m3, origin_radius_km, destination_radius_km, status, carrier:profiles!trips_carrier_id_fkey(full_name), vehicle:vehicles!trips_vehicle_id_fkey(plate_number, cargo_length_cm, cargo_width_cm, cargo_height_cm, max_payload_kg), offers!offers_trip_id_fkey(id, request:shipment_requests!offers_request_id_fkey(status, accepted_offer_id, packages(length_cm, width_cm, height_cm, weight_kg, quantity)))" as const

const tripDetailSelect =
  "id, origin_city, destination_city, departure_date, arrival_date, available_weight_kg, available_volume_m3, origin_radius_km, destination_radius_km, status, created_at, carrier:profiles!trips_carrier_id_fkey(full_name), vehicle:vehicles!trips_vehicle_id_fkey(plate_number, vehicle_type, cargo_length_cm, cargo_width_cm, cargo_height_cm, max_payload_kg), offers!offers_trip_id_fkey(id, price_sar, status, request:shipment_requests!offers_request_id_fkey(id, ref_no, pickup_city, destination_city, status, accepted_offer_id, packages(length_cm, width_cm, height_cm, weight_kg, quantity), customer:profiles!shipment_requests_customer_id_fkey(full_name)))" as const

function isTripStatus(value: string): value is TripStatus {
  return tripStatuses.some((status) => status === value)
}

function parsePage(page: string | undefined) {
  const parsed = Number(page)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1
}

export function parseTripListFilters(input: {
  status?: string
  page?: string
}): TripListFilters {
  const status = input.status && isTripStatus(input.status) ? input.status : undefined
  return { status, page: parsePage(input.page) }
}

export function tripsHref(filters: TripListFilters, page: number) {
  const search = new URLSearchParams()
  if (filters.status) search.set("status", filters.status)
  if (page > 1) search.set("page", String(page))
  const qs = search.toString()
  return qs ? `/trips?${qs}` : "/trips"
}

function one<T>(value: T | T[] | null | undefined): T | null {
  if (value == null) return null
  return Array.isArray(value) ? (value[0] ?? null) : value
}

function text(value: string | null | undefined) {
  return value ?? ""
}

export function acceptedShipments(
  offers: {
    id: string
    request:
      | {
          status: string
          accepted_offer_id: string | null
          packages: CapacityShipment["packages"]
        }
      | {
          status: string
          accepted_offer_id: string | null
          packages: CapacityShipment["packages"]
        }[]
      | null
  }[],
): CapacityShipment[] {
  const shipments: CapacityShipment[] = []
  for (const offer of offers) {
    const request = one(offer.request)
    if (!request || request.accepted_offer_id !== offer.id) continue
    shipments.push({ status: request.status, packages: request.packages ?? [] })
  }
  return shipments
}

function capacityFor(
  vehicle: {
    cargo_length_cm: number
    cargo_width_cm: number
    cargo_height_cm: number
    max_payload_kg: number
  } | null,
  availableVolumeM3: number,
  availableWeightKg: number,
  shipments: CapacityShipment[],
) {
  return tripCapacity({
    cargoLengthCm: vehicle?.cargo_length_cm ?? 0,
    cargoWidthCm: vehicle?.cargo_width_cm ?? 0,
    cargoHeightCm: vehicle?.cargo_height_cm ?? 0,
    maxPayloadKg: vehicle?.max_payload_kg ?? 0,
    availableVolumeM3,
    availableWeightKg,
    shipments,
  })
}

export async function listTrips(filters: TripListFilters): Promise<TripListResult> {
  const supabase = await createClient()
  const from = (filters.page - 1) * tripsPageSize
  const to = from + tripsPageSize - 1

  let query = supabase.from("trips").select(tripListSelect, { count: "exact" })
  if (filters.status) query = query.eq("status", filters.status)

  const { data, error, count } = await query
    .order("departure_date", { ascending: true })
    .range(from, to)

  if (error) throw new Error(error.message)

  const rows = (data ?? []).map((row) => {
    const carrier = one(row.carrier)
    const vehicle = one(row.vehicle)
    const shipments = acceptedShipments(row.offers ?? [])
    return {
      id: row.id,
      origin_city: row.origin_city,
      destination_city: row.destination_city,
      departure_date: row.departure_date,
      arrival_date: row.arrival_date,
      available_weight_kg: row.available_weight_kg,
      available_volume_m3: row.available_volume_m3,
      origin_radius_km: row.origin_radius_km,
      destination_radius_km: row.destination_radius_km,
      status: row.status,
      carrier_name: text(carrier?.full_name),
      plate_number: text(vehicle?.plate_number),
      capacity: capacityFor(vehicle, row.available_volume_m3, row.available_weight_kg, shipments),
    }
  })

  return { rows, count: count ?? rows.length }
}

export async function getTrip(id: string): Promise<TripDetail | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("trips")
    .select(tripDetailSelect)
    .eq("id", id)
    .order("created_at", { referencedTable: "offers", ascending: false })
    .maybeSingle()

  if (error) throw new Error(error.message)
  if (!data) return null

  const carrier = one(data.carrier)
  const vehicleRow = one(data.vehicle)
  const shipments: TripShipment[] = []
  const otherOffers: TripOtherOffer[] = []
  const booked: CapacityShipment[] = []

  for (const offer of data.offers ?? []) {
    const request = one(offer.request)
    const customer = one(request?.customer ?? null)
    const pickup = text(request?.pickup_city)
    const destination = text(request?.destination_city)

    if (request && request.accepted_offer_id === offer.id) {
      const packages = request.packages ?? []
      const cargo = measurePackages(packages)
      booked.push({ status: request.status, packages })
      shipments.push({
        offer_id: offer.id,
        request_id: request.id,
        ref_no: request.ref_no,
        pickup_city: pickup,
        destination_city: destination,
        customer_name: text(customer?.full_name),
        request_status: request.status,
        volumeM3: cargo.volumeM3,
        weightKg: cargo.weightKg,
      })
      continue
    }

    otherOffers.push({
      id: offer.id,
      request_id: text(request?.id),
      ref_no: request?.ref_no ?? null,
      pickup_city: pickup,
      destination_city: destination,
      price_sar: offer.price_sar,
      status: offer.status,
    })
  }

  return {
    id: data.id,
    origin_city: data.origin_city,
    destination_city: data.destination_city,
    departure_date: data.departure_date,
    arrival_date: data.arrival_date,
    available_weight_kg: data.available_weight_kg,
    available_volume_m3: data.available_volume_m3,
    origin_radius_km: data.origin_radius_km,
    destination_radius_km: data.destination_radius_km,
    status: data.status,
    created_at: data.created_at,
    carrier_name: text(carrier?.full_name),
    vehicle: vehicleRow
      ? {
          plate_number: vehicleRow.plate_number,
          vehicle_type: vehicleRow.vehicle_type,
          cargo_length_cm: vehicleRow.cargo_length_cm,
          cargo_width_cm: vehicleRow.cargo_width_cm,
          cargo_height_cm: vehicleRow.cargo_height_cm,
          max_payload_kg: vehicleRow.max_payload_kg,
        }
      : null,
    shipments,
    otherOffers,
    capacity: capacityFor(
      vehicleRow,
      data.available_volume_m3,
      data.available_weight_kg,
      booked,
    ),
  }
}
