/**
 * Offer reads.
 *
 * Teammates: put read-only queries for public.offers here.
 * The route is not a column on offers. Join public.trips on trip_id
 * and read origin_city and destination_city.
 * The carrier name is public.profiles.full_name via carrier_id.
 * Paginate lists with .range() — 20 rows per page.
 */

import { createClient } from "@/lib/supabase/server"
import type { Database } from "@/types/database.types"

type OfferRow = Database["public"]["Tables"]["offers"]["Row"]
type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"]

export const offersPageSize = 20

export const offerStatuses = ["pending", "accepted", "rejected", "withdrawn"] as const satisfies readonly Database["public"]["Enums"]["offer_status"][]

export type OfferStatus = (typeof offerStatuses)[number]

export type OfferListFilters = {
  status?: OfferStatus
  page: number
}

export type OfferListRow = Pick<OfferRow, "id" | "request_id" | "price_sar" | "proposed_pickup_at" | "status"> & {
  carrier_name: ProfileRow["full_name"]
  ref_no: number | null
  pickup_city: string
  destination_city: string
  trip_origin: string
  trip_destination: string
}

export type OfferListResult = {
  rows: OfferListRow[]
  count: number
}

const offerListSelect =
  "id, request_id, price_sar, proposed_pickup_at, status, carrier:profiles!offers_carrier_id_fkey(full_name), request:shipment_requests!offers_request_id_fkey(ref_no, pickup_city, destination_city), trip:trips!offers_trip_id_fkey(origin_city, destination_city)" as const

function isOfferStatus(value: string): value is OfferStatus {
  return offerStatuses.some((status) => status === value)
}

function parsePage(page: string | undefined) {
  const parsed = Number(page)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1
}

export function parseOfferListFilters(input: {
  status?: string
  page?: string
}): OfferListFilters {
  const status = input.status && isOfferStatus(input.status) ? input.status : undefined
  return { status, page: parsePage(input.page) }
}

export function offersHref(filters: OfferListFilters, page: number) {
  const search = new URLSearchParams()
  if (filters.status) search.set("status", filters.status)
  if (page > 1) search.set("page", String(page))
  const qs = search.toString()
  return qs ? `/offers?${qs}` : "/offers"
}

function one<T>(value: T | T[] | null | undefined): T | null {
  if (value == null) return null
  return Array.isArray(value) ? (value[0] ?? null) : value
}

function text(value: string | null | undefined) {
  return value ?? ""
}

export async function listOffers(filters: OfferListFilters): Promise<OfferListResult> {
  const supabase = await createClient()
  const from = (filters.page - 1) * offersPageSize
  const to = from + offersPageSize - 1

  let query = supabase.from("offers").select(offerListSelect, { count: "exact" })
  if (filters.status) query = query.eq("status", filters.status)

  const { data, error, count } = await query.order("created_at", { ascending: false }).range(from, to)

  if (error) throw new Error(error.message)

  const rows = (data ?? []).map((row) => {
    const request = one(row.request)
    const trip = one(row.trip)
    return {
      id: row.id,
      request_id: row.request_id,
      price_sar: row.price_sar,
      proposed_pickup_at: row.proposed_pickup_at,
      status: row.status,
      carrier_name: text(one(row.carrier)?.full_name),
      ref_no: request?.ref_no ?? null,
      pickup_city: text(request?.pickup_city),
      destination_city: text(request?.destination_city),
      trip_origin: text(trip?.origin_city),
      trip_destination: text(trip?.destination_city),
    }
  })

  return { rows, count: count ?? rows.length }
}
