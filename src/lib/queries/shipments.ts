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

const shipmentListSelect =
  "id, pickup_city, destination_city, preferred_pickup_date, status, late_cancellation, created_at, customer:profiles!shipment_requests_customer_id_fkey(full_name)" as const

export function parseShipmentListPage(page: string | undefined) {
  const parsed = Number(page)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1
}

function customerName(customer: { full_name: string } | { full_name: string }[] | null) {
  if (!customer) return ""
  if (Array.isArray(customer)) return customer[0]?.full_name ?? ""
  return customer.full_name
}

export async function listShipments(page: number): Promise<ShipmentListResult> {
  const supabase = await createClient()
  const from = (page - 1) * shipmentsPageSize
  const to = from + shipmentsPageSize - 1

  const { data, error, count } = await supabase
    .from("shipment_requests")
    .select(shipmentListSelect, { count: "exact" })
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
