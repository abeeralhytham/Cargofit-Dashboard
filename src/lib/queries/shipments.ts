/**
 * Shipment reads.
 *
 * Teammates: put read-only queries for public.shipment_requests,
 * public.packages, and public.status_history here.
 * Cancel a request with supabase.rpc("cancel_request").
 * Paginate lists with .range() — 20 rows per page.
 */

import { createClient } from "@/lib/supabase/server"
import type { Database } from "@/types/database.types"

type ShipmentRequestRow = Database["public"]["Tables"]["shipment_requests"]["Row"]
type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"]

export const shipmentsPageSize = 20

export type ShipmentListRow = Pick<
  ShipmentRequestRow,
  | "id"
  | "ref_no"
  | "pickup_city"
  | "destination_city"
  | "preferred_pickup_date"
  | "status"
  | "late_cancellation"
  | "created_at"
> & {
  customer_name: ProfileRow["full_name"]
}

export type ShipmentListResult = {
  rows: ShipmentListRow[]
  count: number
}

export const requestStatuses = [
  "open",
  "offered",
  "confirmed",
  "picked_up",
  "in_transit",
  "delivered",
  "cancelled",
] as const satisfies readonly Database["public"]["Enums"]["request_status"][]

export type RequestStatus = (typeof requestStatuses)[number]

export type ShipmentListFilters = {
  status?: RequestStatus
  from?: string
  to?: string
  city?: string
  page: number
}

const shipmentListSelect =
  "id, ref_no, pickup_city, destination_city, preferred_pickup_date, status, late_cancellation, created_at, customer:profiles!shipment_requests_customer_id_fkey(full_name)" as const

function isRequestStatus(value: string): value is RequestStatus {
  return requestStatuses.some((status) => status === value)
}

function isIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split("-").map(Number)
  const utc = new Date(Date.UTC(year, month - 1, day))
  return utc.getUTCFullYear() === year && utc.getUTCMonth() === month - 1 && utc.getUTCDate() === day
}

function parsePage(page: string | undefined) {
  const parsed = Number(page)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1
}

export function parseShipmentListFilters(input: {
  status?: string
  from?: string
  to?: string
  city?: string
  page?: string
}): ShipmentListFilters {
  const status = input.status && isRequestStatus(input.status) ? input.status : undefined
  const from = input.from && isIsoDate(input.from) ? input.from : undefined
  const to = input.to && isIsoDate(input.to) ? input.to : undefined
  const city = input.city?.trim() || undefined
  return { status, from, to, city, page: parsePage(input.page) }
}

export function shipmentsHref(filters: ShipmentListFilters, page: number) {
  const search = new URLSearchParams()
  if (filters.status) search.set("status", filters.status)
  if (filters.from) search.set("from", filters.from)
  if (filters.to) search.set("to", filters.to)
  if (filters.city) search.set("city", filters.city)
  if (page > 1) search.set("page", String(page))
  const qs = search.toString()
  return qs ? `/shipments?${qs}` : "/shipments"
}

export function ilikeTerm(city: string) {
  const cleaned = city.replace(/[%_,().*\\"]/g, "").trim()
  if (!cleaned) return null
  return `"%${cleaned}%"`
}

/** Start of a YYYY-MM-DD calendar day in Asia/Riyadh (UTC+3). */
export function riyadhDayStart(date: string) {
  return new Date(`${date}T00:00:00+03:00`).toISOString()
}

export function riyadhNextDayStart(date: string) {
  const [year, month, day] = date.split("-").map(Number)
  const next = new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10)
  return riyadhDayStart(next)
}

function customerName(customer: { full_name: string } | { full_name: string }[] | null) {
  if (!customer) return ""
  if (Array.isArray(customer)) return customer[0]?.full_name ?? ""
  return customer.full_name
}

export async function listShipments(filters: ShipmentListFilters): Promise<ShipmentListResult> {
  const supabase = await createClient()
  const from = (filters.page - 1) * shipmentsPageSize
  const to = from + shipmentsPageSize - 1

  let query = supabase.from("shipment_requests").select(shipmentListSelect, { count: "exact" })

  if (filters.status) query = query.eq("status", filters.status)
  if (filters.from) query = query.gte("created_at", riyadhDayStart(filters.from))
  if (filters.to) query = query.lt("created_at", riyadhNextDayStart(filters.to))

  const term = filters.city ? ilikeTerm(filters.city) : null
  if (term) query = query.or(`pickup_city.ilike.${term},destination_city.ilike.${term}`)

  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .range(from, to)

  if (error) throw new Error(error.message)

  const rows = (data ?? []).map((row) => ({
    id: row.id,
    ref_no: row.ref_no,
    pickup_city: row.pickup_city,
    destination_city: row.destination_city,
    preferred_pickup_date: row.preferred_pickup_date,
    status: row.status,
    late_cancellation: row.late_cancellation,
    created_at: row.created_at,
    customer_name: customerName(row.customer),
  }))

  return { rows, count: count ?? rows.length }
}

type PackageRow = Database["public"]["Tables"]["packages"]["Row"]
type OfferRow = Database["public"]["Tables"]["offers"]["Row"]
type TripRow = Database["public"]["Tables"]["trips"]["Row"]
type VehicleRow = Database["public"]["Tables"]["vehicles"]["Row"]
type HistoryRow = Database["public"]["Tables"]["status_history"]["Row"]

export type ShipmentPackage = Pick<
  PackageRow,
  | "id"
  | "description"
  | "length_cm"
  | "width_cm"
  | "height_cm"
  | "weight_kg"
  | "quantity"
  | "dimension_source"
>

export type ShipmentOffer = {
  id: OfferRow["id"]
  accepted: boolean
  carrier_name: ProfileRow["full_name"]
  vehicle_type: VehicleRow["vehicle_type"]
  trip_origin: TripRow["origin_city"]
  trip_destination: TripRow["destination_city"]
  departure_date: TripRow["departure_date"]
  price_sar: OfferRow["price_sar"]
  proposed_pickup_at: OfferRow["proposed_pickup_at"]
  status: OfferRow["status"]
}

export type ShipmentHistoryEntry = {
  id: HistoryRow["id"]
  status: HistoryRow["status"]
  changed_at: HistoryRow["changed_at"]
  changed_by_name: string
  note: HistoryRow["note"]
}

export type ShipmentDetail = Pick<
  ShipmentRequestRow,
  | "id"
  | "ref_no"
  | "pickup_address"
  | "pickup_city"
  | "pickup_lat"
  | "pickup_lng"
  | "destination_address"
  | "destination_city"
  | "destination_lat"
  | "destination_lng"
  | "preferred_pickup_date"
  | "status"
  | "created_at"
  | "updated_at"
  | "transport_document_no"
  | "cancel_reason"
  | "late_cancellation"
> & {
  customer_name: ProfileRow["full_name"]
  customer_phone: ProfileRow["phone"]
  cancelled_by_name: string | null
  packages: ShipmentPackage[]
  offers: ShipmentOffer[]
  history: ShipmentHistoryEntry[]
  totals: {
    count: number
    weightKg: number
    volumeM3: number
  }
}

const shipmentDetailSelect =
  "id, ref_no, pickup_address, pickup_city, pickup_lat, pickup_lng, destination_address, destination_city, destination_lat, destination_lng, preferred_pickup_date, status, created_at, updated_at, transport_document_no, cancel_reason, late_cancellation, accepted_offer_id, customer:profiles!shipment_requests_customer_id_fkey(full_name, phone), canceller:profiles!shipment_requests_cancelled_by_fkey(full_name), packages(id, description, length_cm, width_cm, height_cm, weight_kg, quantity, dimension_source), offers!offers_request_id_fkey(id, price_sar, proposed_pickup_at, status, carrier:profiles!offers_carrier_id_fkey(full_name), trip:trips!offers_trip_id_fkey(origin_city, destination_city, departure_date, vehicle:vehicles!trips_vehicle_id_fkey(vehicle_type))), status_history(id, status, note, changed_at, actor:profiles!status_history_changed_by_fkey(full_name))" as const

function one<T>(value: T | T[] | null | undefined): T | null {
  if (value == null) return null
  return Array.isArray(value) ? (value[0] ?? null) : value
}

function text(value: string | null | undefined) {
  return value ?? ""
}

export async function getShipment(id: string): Promise<ShipmentDetail | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("shipment_requests")
    .select(shipmentDetailSelect)
    .eq("id", id)
    .order("changed_at", { referencedTable: "status_history", ascending: true })
    .order("created_at", { referencedTable: "offers", ascending: false })
    .maybeSingle()

  if (error) throw new Error(error.message)
  if (!data) return null

  const customer = one(data.customer)
  const canceller = one(data.canceller)
  const packages = data.packages ?? []
  const offers = (data.offers ?? []).map((offer) => {
    const carrier = one(offer.carrier)
    const trip = one(offer.trip)
    const vehicle = one(trip?.vehicle ?? null)
    return {
      id: offer.id,
      accepted: offer.id === data.accepted_offer_id,
      carrier_name: text(carrier?.full_name),
      vehicle_type: text(vehicle?.vehicle_type),
      trip_origin: text(trip?.origin_city),
      trip_destination: text(trip?.destination_city),
      departure_date: text(trip?.departure_date),
      price_sar: offer.price_sar,
      proposed_pickup_at: offer.proposed_pickup_at,
      status: offer.status,
    }
  })

  const history = (data.status_history ?? []).map((entry) => ({
    id: entry.id,
    status: entry.status,
    changed_at: entry.changed_at,
    changed_by_name: text(one(entry.actor)?.full_name),
    note: entry.note,
  }))

  let count = 0
  let weightKg = 0
  let volumeM3 = 0
  for (const item of packages) {
    count += item.quantity
    weightKg += item.weight_kg * item.quantity
    volumeM3 += (item.length_cm * item.width_cm * item.height_cm * item.quantity) / 1_000_000
  }

  return {
    id: data.id,
    ref_no: data.ref_no,
    pickup_address: data.pickup_address,
    pickup_city: data.pickup_city,
    pickup_lat: data.pickup_lat,
    pickup_lng: data.pickup_lng,
    destination_address: data.destination_address,
    destination_city: data.destination_city,
    destination_lat: data.destination_lat,
    destination_lng: data.destination_lng,
    preferred_pickup_date: data.preferred_pickup_date,
    status: data.status,
    created_at: data.created_at,
    updated_at: data.updated_at,
    transport_document_no: data.transport_document_no,
    cancel_reason: data.cancel_reason,
    late_cancellation: data.late_cancellation,
    customer_name: text(customer?.full_name),
    customer_phone: text(customer?.phone),
    cancelled_by_name: canceller?.full_name ?? null,
    packages,
    offers,
    history,
    totals: { count, weightKg, volumeM3 },
  }
}
