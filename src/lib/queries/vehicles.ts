/**
 * Vehicle reads.
 *
 * Teammates: put read-only queries for public.vehicles here.
 * Cargo size is cargo_length_cm, cargo_width_cm, and cargo_height_cm.
 * Paginate lists with .range() — 20 rows per page.
 */

import { createClient } from "@/lib/supabase/server"
import type { Database } from "@/types/database.types"

type VehicleRow = Database["public"]["Tables"]["vehicles"]["Row"]
type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"]

export const vehiclesPageSize = 20

export type VehicleListFilters = {
  plate?: string
  page: number
}

export type VehicleListRow = Pick<
  VehicleRow,
  | "id"
  | "vehicle_type"
  | "plate_number"
  | "cargo_length_cm"
  | "cargo_width_cm"
  | "cargo_height_cm"
  | "max_payload_kg"
  | "created_at"
> & {
  carrier_name: ProfileRow["full_name"]
}

export type VehicleListResult = {
  rows: VehicleListRow[]
  count: number
}

const vehicleListSelect =
  "id, vehicle_type, plate_number, cargo_length_cm, cargo_width_cm, cargo_height_cm, max_payload_kg, created_at, carrier:profiles!vehicles_carrier_id_fkey(full_name)" as const

function parsePage(page: string | undefined) {
  const parsed = Number(page)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1
}

export function parseVehicleListFilters(input: {
  plate?: string
  page?: string
}): VehicleListFilters {
  const plate = input.plate?.trim() || undefined
  return { plate, page: parsePage(input.page) }
}

export function vehiclesHref(filters: VehicleListFilters, page: number) {
  const search = new URLSearchParams()
  if (filters.plate) search.set("plate", filters.plate)
  if (page > 1) search.set("page", String(page))
  const qs = search.toString()
  return qs ? `/vehicles?${qs}` : "/vehicles"
}

export function plateTerm(plate: string) {
  const cleaned = plate.replace(/[%_\\]/g, "").trim()
  if (!cleaned) return null
  return `%${cleaned}%`
}

function one<T>(value: T | T[] | null | undefined): T | null {
  if (value == null) return null
  return Array.isArray(value) ? (value[0] ?? null) : value
}

export async function listVehicles(filters: VehicleListFilters): Promise<VehicleListResult> {
  const supabase = await createClient()
  const from = (filters.page - 1) * vehiclesPageSize
  const to = from + vehiclesPageSize - 1

  let query = supabase.from("vehicles").select(vehicleListSelect, { count: "exact" })
  const term = filters.plate ? plateTerm(filters.plate) : null
  if (term) query = query.ilike("plate_number", term)

  const { data, error, count } = await query.order("created_at", { ascending: false }).range(from, to)

  if (error) throw new Error(error.message)

  const rows = (data ?? []).map((row) => ({
    id: row.id,
    vehicle_type: row.vehicle_type,
    plate_number: row.plate_number,
    cargo_length_cm: row.cargo_length_cm,
    cargo_width_cm: row.cargo_width_cm,
    cargo_height_cm: row.cargo_height_cm,
    max_payload_kg: row.max_payload_kg,
    created_at: row.created_at,
    carrier_name: one(row.carrier)?.full_name ?? "",
  }))

  return { rows, count: count ?? rows.length }
}
