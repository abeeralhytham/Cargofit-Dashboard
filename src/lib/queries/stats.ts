/**
 * Overview reads.
 *
 * Counts and the five newest shipment_requests. This file does not mutate data.
 * License verification has no confirmed column in this repo, so the pending
 * license count exists only in the preview sample.
 *
 * trip_status is documented here as active | completed | cancelled
 * (src/lib/constants.ts and the Trips page TODO). The active-trips count
 * uses status = 'active'.
 */

import { requestStatus, tripStatus } from "@/lib/constants"
import { buildDemoOverview } from "@/lib/overview-demo-data"
import { isPreviewAllowed } from "@/lib/preview"
import { createClient } from "@/lib/supabase/server"
import type { Database } from "@/types/database.types"

const requestStatuses = [
  "open",
  "offered",
  "confirmed",
  "picked_up",
  "in_transit",
  "delivered",
  "cancelled",
] as const satisfies readonly (keyof typeof requestStatus)[]

const inProgressStatuses = ["confirmed", "picked_up", "in_transit"] as const satisfies readonly (keyof typeof requestStatus)[]

const activeTripStatus = "active" satisfies keyof typeof tripStatus

export type RequestStatus = (typeof requestStatuses)[number]

export type OverviewRequest = {
  id: string
  refNo: number | null
  pickupCity: string | null
  destinationCity: string | null
  customerName: string | null
  status: RequestStatus
  createdAt: string
}

export type OverviewTrendPoint = {
  date: string
  count: number
}

export type OverviewStatusCount = {
  status: RequestStatus
  count: number
}

export type OverviewStats = {
  customers: number
  carriers: number
  suspended: number
  openRequests: number
  inProgress: number
  delivered: number
  activeTrips: number
  /** A number in preview. Null when Supabase is connected, until the license schema is confirmed. */
  pendingLicenses: number | null
  requests: OverviewRequest[]
  /** Requests created on each of the last 30 Asia/Riyadh days, oldest first. Empty in preview. */
  trend: OverviewTrendPoint[]
  /** One count per request_status value. Empty in preview. */
  byStatus: OverviewStatusCount[]
}

function assertPreviewAllowed() {
  // PREVIEW: production builds and configured projects must not receive this sample.
  if (process.env.NODE_ENV === "production" || !isPreviewAllowed()) {
    throw new Error("Preview overview data is not available.")
  }
}

/**
 * PREVIEW: in-memory stand-in for the Overview counts and five newest requests.
 * Every city and customer name starts with "Preview". Never call this when
 * Supabase is configured or when NODE_ENV is production.
 */
export function getPreviewOverview(): OverviewStats {
  assertPreviewAllowed()

  return {
    customers: 14,
    carriers: 8,
    suspended: 3,
    openRequests: 6,
    inProgress: 5,
    delivered: 9,
    activeTrips: 4,
    pendingLicenses: 3,
    trend: [],
    byStatus: [],
    requests: [
      request("preview-request-1", "Preview Riyadh", "Preview Jeddah", "Preview Customer — Sara Alharbi", "open", "2026-11-10T06:30:00.000Z"),
      request("preview-request-2", "Preview Dammam", "Preview Riyadh", "Preview Customer — Nora Alsaleh", "offered", "2026-11-09T09:15:00.000Z"),
      request("preview-request-3", "Preview Jeddah", "Preview Abha", "Preview Customer — Sara Alharbi", "confirmed", "2026-11-08T11:00:00.000Z"),
      request("preview-request-4", "Preview Riyadh", "Preview Tabuk", "Preview Customer — Lina Almutairi", "in_transit", "2026-11-07T07:45:00.000Z"),
      request("preview-request-5", "Preview Khobar", "Preview Jeddah", "Preview Customer — Nora Alsaleh", "delivered", "2026-11-06T13:20:00.000Z"),
    ],
  }
}

/** Local development only. In-memory sample. Does not call Supabase. */
export function getDemoOverview(): OverviewStats {
  if (process.env.NODE_ENV !== "development") {
    throw new Error("Demo overview data is not available.")
  }
  return buildDemoOverview(riyadhTodayKey())
}

function request(
  id: string,
  pickupCity: string,
  destinationCity: string,
  customerName: string,
  status: RequestStatus,
  createdAt: string,
): OverviewRequest {
  return { id, refNo: null, pickupCity, destinationCity, customerName, status, createdAt }
}

function isRequestStatus(value: unknown): value is RequestStatus {
  return requestStatuses.some((status) => status === value)
}

function textOrNull(value: unknown) {
  return typeof value === "string" ? value : null
}

function refNumber(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return Math.trunc(value)
  if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) return Math.trunc(Number(value))
  return null
}

type OverviewClient = Awaited<ReturnType<typeof createClient>>
type PublicEnums = Database["public"]["Enums"]

type CountExactArgs =
  | [supabase: OverviewClient, table: "profiles", column: "role", value: PublicEnums["user_role"]]
  | [supabase: OverviewClient, table: "profiles", column: "account_status", value: PublicEnums["account_status"]]
  | [supabase: OverviewClient, table: "shipment_requests", column: "status", value: PublicEnums["request_status"]]
  | [supabase: OverviewClient, table: "trips", column: "status", value: PublicEnums["trip_status"]]

async function countExact(...args: CountExactArgs) {
  const supabase = args[0]

  switch (args[1]) {
    case "profiles": {
      if (args[2] === "role") {
        const { count, error } = await supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("role", args[3])
        if (error) throw new Error(error.message)
        return count ?? 0
      }

      const { count, error } = await supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("account_status", args[3])
      if (error) throw new Error(error.message)
      return count ?? 0
    }
    case "shipment_requests": {
      const { count, error } = await supabase
        .from("shipment_requests")
        .select("id", { count: "exact", head: true })
        .eq("status", args[3])
      if (error) throw new Error(error.message)
      return count ?? 0
    }
    case "trips": {
      const { count, error } = await supabase
        .from("trips")
        .select("id", { count: "exact", head: true })
        .eq("status", args[3])
      if (error) throw new Error(error.message)
      return count ?? 0
    }
  }
}

async function latestRequests(
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<OverviewRequest[]> {
  const { data, error } = await supabase
    .from("shipment_requests")
    .select("id, ref_no, customer_id, pickup_city, destination_city, status, created_at")
    .order("created_at", { ascending: false })
    .limit(5)

  if (error) throw new Error(error.message)

  const parsed = (data ?? []).map((value) => {
    if (!value || typeof value !== "object") throw new Error("Unexpected shipment request.")
    const row = value as Record<string, unknown>
    if (typeof row.id !== "string" || typeof row.customer_id !== "string" || typeof row.created_at !== "string") {
      throw new Error("Unexpected shipment request.")
    }
    if (!isRequestStatus(row.status)) throw new Error("Unexpected shipment request.")

    return {
      id: row.id,
      refNo: refNumber(row.ref_no),
      customerId: row.customer_id,
      pickupCity: textOrNull(row.pickup_city),
      destinationCity: textOrNull(row.destination_city),
      status: row.status,
      createdAt: row.created_at,
    }
  })

  const customerIds = [...new Set(parsed.map((row) => row.customerId))]
  const names = new Map<string, string | null>()

  if (customerIds.length > 0) {
    const { data: profiles, error: profileError } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", customerIds)

    if (profileError) throw new Error(profileError.message)

    for (const value of profiles ?? []) {
      if (!value || typeof value !== "object") throw new Error("Unexpected profile row.")
      const profile = value as Record<string, unknown>
      if (typeof profile.id !== "string") throw new Error("Unexpected profile row.")
      names.set(profile.id, textOrNull(profile.full_name))
    }
  }

  return parsed.map((row) => ({
    id: row.id,
    refNo: row.refNo,
    pickupCity: row.pickupCity,
    destinationCity: row.destinationCity,
    customerName: names.get(row.customerId) ?? null,
    status: row.status,
    createdAt: row.createdAt,
  }))
}

/** Asia/Riyadh is UTC+3 year-round. Day keys stay calendar dates, not instants. */
function riyadhTodayKey() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Riyadh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date())
}

export function addDays(key: string, days: number) {
  const [year, month, day] = key.split("-").map(Number)
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10)
}

export function riyadhDayBounds(key: string) {
  const [year, month, day] = key.split("-").map(Number)
  const start = new Date(Date.UTC(year, month - 1, day, -3, 0, 0, 0))
  const end = new Date(Date.UTC(year, month - 1, day + 1, -3, 0, 0, 0))
  return { start: start.toISOString(), end: end.toISOString() }
}

async function countCreatedBetween(
  supabase: Awaited<ReturnType<typeof createClient>>,
  start: string,
  end: string,
) {
  const { count, error } = await supabase
    .from("shipment_requests")
    .select("id", { count: "exact", head: true })
    .gte("created_at", start)
    .lt("created_at", end)

  if (error) throw new Error(error.message)
  return count ?? 0
}

async function creationTrend(
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<OverviewTrendPoint[]> {
  const today = riyadhTodayKey()
  const days = Array.from({ length: 30 }, (_, index) => addDays(today, index - 29))

  return Promise.all(
    days.map(async (date) => {
      const { start, end } = riyadhDayBounds(date)
      return { date, count: await countCreatedBetween(supabase, start, end) }
    }),
  )
}

async function statusCounts(
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<OverviewStatusCount[]> {
  return Promise.all(
    requestStatuses.map(async (status) => ({
      status,
      count: await countExact(supabase, "shipment_requests", "status", status),
    })),
  )
}

export async function getOverviewStats(): Promise<OverviewStats> {
  const supabase = await createClient()

  const [customers, carriers, suspended, openRequests, inProgressResult, delivered, activeTrips, requests, trend, byStatus] =
    await Promise.all([
      countExact(supabase, "profiles", "role", "customer"),
      countExact(supabase, "profiles", "role", "carrier"),
      countExact(supabase, "profiles", "account_status", "suspended"),
      countExact(supabase, "shipment_requests", "status", "open"),
      supabase
        .from("shipment_requests")
        .select("id", { count: "exact", head: true })
        .in("status", [...inProgressStatuses]),
      countExact(supabase, "shipment_requests", "status", "delivered"),
      countExact(supabase, "trips", "status", activeTripStatus),
      latestRequests(supabase),
      creationTrend(supabase),
      statusCounts(supabase),
    ])

  if (inProgressResult.error) throw new Error(inProgressResult.error.message)

  return {
    customers,
    carriers,
    suspended,
    openRequests,
    inProgress: inProgressResult.count ?? 0,
    delivered,
    activeTrips,
    pendingLicenses: null,
    requests,
    trend,
    byStatus,
  }
}
