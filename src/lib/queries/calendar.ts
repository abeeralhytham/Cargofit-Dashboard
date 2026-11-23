/**
 * Calendar reads.
 *
 * Confirmed schedule columns: shipment_requests.preferred_pickup_date,
 * trips.departure_date, and trips.arrival_date. This file does not mutate data.
 */

import { createClient } from "@/lib/supabase/server"

export type CalendarEventKind = "shipment" | "departure" | "arrival"

export type CalendarEvent = {
  id: string
  kind: CalendarEventKind
  date: string
  origin: string
  destination: string
  status: string
  href: string
  /** shipment_requests.ref_no. Present on shipment pickups. */
  refNo?: number | null
}

const kindOrder: Record<CalendarEventKind, number> = {
  shipment: 0,
  departure: 1,
  arrival: 2,
}

function pad(value: number) {
  return String(value).padStart(2, "0")
}

export function shiftDate(isoDate: string, days: number) {
  const [year, month, day] = isoDate.split("-").map(Number)
  const date = new Date(Date.UTC(year, month - 1, day + days))
  return date.toISOString().slice(0, 10)
}

export function monthRange(year: number, month: number) {
  const start = `${year}-${pad(month)}-01`
  const nextMonth = month === 12 ? 1 : month + 1
  const nextYear = month === 12 ? year + 1 : year
  return { start, end: `${nextYear}-${pad(nextMonth)}-01` }
}

/** Calendar day for a date or timestamptz, in Asia/Riyadh. */
export function riyadhDateKey(value: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Riyadh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date)
}

function text(value: unknown) {
  return typeof value === "string" && value.trim() ? value : "—"
}

function refNumber(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return Math.trunc(value)
  if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) return Math.trunc(Number(value))
  return null
}

export function inMonth(date: string, start: string, end: string) {
  return date >= start && date < end
}

export async function getCalendarEvents(year: number, month: number): Promise<CalendarEvent[]> {
  const { start, end } = monthRange(year, month)
  const supabase = await createClient()
  const from = shiftDate(start, -1)
  const to = shiftDate(end, 1)

  const tripColumns = "id, origin_city, destination_city, departure_date, arrival_date, status"
  const [shipments, departures, arrivals] = await Promise.all([
    supabase
      .from("shipment_requests")
      .select("id, ref_no, pickup_city, destination_city, preferred_pickup_date, status")
      .gte("preferred_pickup_date", from)
      .lt("preferred_pickup_date", to)
      .order("preferred_pickup_date", { ascending: true })
      .limit(1000),
    supabase
      .from("trips")
      .select(tripColumns)
      .gte("departure_date", from)
      .lt("departure_date", to)
      .order("departure_date", { ascending: true })
      .limit(1000),
    supabase
      .from("trips")
      .select(tripColumns)
      .gte("arrival_date", from)
      .lt("arrival_date", to)
      .order("arrival_date", { ascending: true })
      .limit(1000),
  ])

  if (shipments.error) throw new Error(shipments.error.message)
  if (departures.error) throw new Error(departures.error.message)
  if (arrivals.error) throw new Error(arrivals.error.message)

  const events: CalendarEvent[] = []

  for (const value of shipments.data ?? []) {
    if (!value || typeof value !== "object") continue
    const row = value as Record<string, unknown>
    if (typeof row.id !== "string" || typeof row.preferred_pickup_date !== "string") continue
    const date = riyadhDateKey(row.preferred_pickup_date)
    if (!date || !inMonth(date, start, end)) continue
    if (typeof row.status !== "string" || row.status === "") continue
    events.push({
      id: row.id,
      kind: "shipment",
      date,
      origin: text(row.pickup_city),
      destination: text(row.destination_city),
      status: row.status,
      href: `/shipments/${row.id}`,
      refNo: refNumber(row.ref_no),
    })
  }

  const trips = new Map<string, TripRow>()
  for (const value of [...(departures.data ?? []), ...(arrivals.data ?? [])]) {
    const trip = parseTrip(value)
    if (trip) trips.set(trip.id, trip)
  }

  for (const trip of trips.values()) {
    const departure = riyadhDateKey(trip.departure)
    if (departure && inMonth(departure, start, end)) {
      events.push({ ...trip.event, kind: "departure", date: departure })
    }
    if (!trip.arrival) continue
    const arrival = riyadhDateKey(trip.arrival)
    if (arrival && inMonth(arrival, start, end)) {
      events.push({ ...trip.event, kind: "arrival", date: arrival })
    }
  }

  events.sort(
    (a, b) =>
      a.date.localeCompare(b.date) || kindOrder[a.kind] - kindOrder[b.kind] || a.id.localeCompare(b.id),
  )
  return events
}

type TripRow = {
  id: string
  departure: string
  arrival: string | null
  event: Omit<CalendarEvent, "kind" | "date">
}

export function parseTrip(value: unknown): TripRow | null {
  if (!value || typeof value !== "object") return null
  const row = value as Record<string, unknown>
  if (typeof row.id !== "string" || typeof row.departure_date !== "string") return null
  if (typeof row.status !== "string" || row.status === "") return null
  return {
    id: row.id,
    departure: row.departure_date,
    arrival: typeof row.arrival_date === "string" && row.arrival_date !== "" ? row.arrival_date : null,
    event: {
      id: row.id,
      origin: text(row.origin_city),
      destination: text(row.destination_city),
      status: row.status,
      href: `/trips/${row.id}`,
    },
  }
}
