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
  "id, pickup_city, destination_city, preferred_pickup_date, status, late_cancellation, created_at, customer:profiles!shipment_requests_customer_id_fkey(full_name)" as const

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

function ilikeTerm(city: string) {
  const cleaned = city.replace(/[%_,().*\\"]/g, "").trim()
  if (!cleaned) return null
  return `"%${cleaned}%"`
}

/** Start of a YYYY-MM-DD calendar day in Asia/Riyadh (UTC+3). */
function riyadhDayStart(date: string) {
  return new Date(`${date}T00:00:00+03:00`).toISOString()
}

function riyadhNextDayStart(date: string) {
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
