/**
 * In-memory Overview sample for local Demo Mode.
 * This module does not read or write Supabase.
 * Every shipment total below is derived from one 30-day series.
 */

import type { OverviewRequest, OverviewStats, OverviewStatusCount, RequestStatus } from "@/lib/queries/stats"

const statuses = [
  "open",
  "offered",
  "confirmed",
  "picked_up",
  "in_transit",
  "delivered",
  "cancelled",
] as const satisfies readonly RequestStatus[]

/** Shares of the 30-day total. Delivered is the largest completed share. */
const statusWeights: Record<RequestStatus, number> = {
  open: 14,
  offered: 10,
  confirmed: 8,
  picked_up: 6,
  in_transit: 7,
  delivered: 40,
  cancelled: 15,
}

const latestPlans: Array<{
  status: RequestStatus
  pickupCity: string
  destinationCity: string
  customerName: string
}> = [
  { status: "open", pickupCity: "Riyadh", destinationCity: "Jeddah", customerName: "Sara Alharbi" },
  { status: "offered", pickupCity: "Dammam", destinationCity: "Riyadh", customerName: "Nora Alsaleh" },
  { status: "confirmed", pickupCity: "Jeddah", destinationCity: "Abha", customerName: "Faisal Alqahtani" },
  { status: "in_transit", pickupCity: "Riyadh", destinationCity: "Tabuk", customerName: "Lina Almutairi" },
  { status: "delivered", pickupCity: "Khobar", destinationCity: "Jeddah", customerName: "Maha Alshehri" },
]

export function addDays(key: string, days: number) {
  const [year, month, day] = key.split("-").map(Number)
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10)
}

function weekday(key: string) {
  const [year, month, day] = key.split("-").map(Number)
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay()
}

export function atRiyadhHour(key: string, hour: number) {
  const [year, month, day] = key.split("-").map(Number)
  return new Date(Date.UTC(year, month - 1, day, hour - 3, 0, 0)).toISOString()
}

/**
 * Weekday volume follows a Saudi business week: quieter on Friday and Saturday.
 * The index offset keeps consecutive weeks from repeating the same counts.
 */
export function dailyVolume(date: string, index: number) {
  const day = weekday(date)
  const base = [3, 4, 5, 4, 5, 2, 1][day] ?? 2
  const wave = [0, 1, 2, 1, 0, 2, 1, 0][index % 8] ?? 0
  return base + (day === 5 || day === 6 ? wave % 2 : wave % 3)
}

export function allocateStatuses(total: number): OverviewStatusCount[] {
  const weightSum = statuses.reduce((sum, status) => sum + statusWeights[status], 0)
  const rows = statuses.map((status) => {
    const exact = (total * statusWeights[status]) / weightSum
    return { status, count: Math.floor(exact), fraction: exact - Math.floor(exact) }
  })
  let remaining = total - rows.reduce((sum, row) => sum + row.count, 0)
  const byRemainder = [...rows].sort(
    (a, b) => b.fraction - a.fraction || statuses.indexOf(a.status) - statuses.indexOf(b.status),
  )
  for (const row of byRemainder) {
    if (remaining === 0) break
    row.count += 1
    remaining -= 1
  }
  return rows.map(({ status, count }) => ({ status, count }))
}

function countOf(counts: OverviewStatusCount[], status: RequestStatus) {
  return counts.find((item) => item.status === status)?.count ?? 0
}

/** `today` is an Asia/Riyadh YYYY-MM-DD key. The returned series ends on that day. */
export function buildDemoOverview(today: string): OverviewStats {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) {
    throw new Error("Demo overview date is invalid.")
  }

  const trend = Array.from({ length: 30 }, (_, index) => ({
    date: addDays(today, index - 29),
    count: dailyVolume(addDays(today, index - 29), index),
  }))
  const trendTotal = trend.reduce((sum, point) => sum + point.count, 0)
  const byStatus = allocateStatuses(trendTotal)
  const statusTotal = byStatus.reduce((sum, item) => sum + item.count, 0)
  const openRequests = countOf(byStatus, "open")
  const inProgress = countOf(byStatus, "confirmed") + countOf(byStatus, "picked_up") + countOf(byStatus, "in_transit")
  const delivered = countOf(byStatus, "delivered")
  const moving = countOf(byStatus, "picked_up") + countOf(byStatus, "in_transit")

  if (trend.length !== 30 || trend.at(-1)?.date !== today || trendTotal !== statusTotal || trendTotal < 1) {
    throw new Error("Demo overview totals are inconsistent.")
  }
  if (byStatus.some((item) => item.count < 1) || byStatus.length !== statuses.length) {
    throw new Error("Demo overview is missing a shipment status.")
  }

  const daySlots = new Map(trend.map((point) => [point.date, point.count]))
  const statusSlots = new Map(byStatus.map((item) => [item.status, item.count]))
  let previousDate = ""
  let hour = 19
  const requests: OverviewRequest[] = latestPlans.map((plan, index) => {
    const date = [...trend].reverse().find((point) => (daySlots.get(point.date) ?? 0) > 0)?.date
    if (!date || (statusSlots.get(plan.status) ?? 0) < 1) {
      throw new Error("Demo overview requests do not match the charts.")
    }
    daySlots.set(date, (daySlots.get(date) ?? 0) - 1)
    statusSlots.set(plan.status, (statusSlots.get(plan.status) ?? 0) - 1)
    hour = date === previousDate ? hour - 2 : 17
    previousDate = date
    if (hour < 8) throw new Error("Demo overview requests do not match the charts.")
    return {
      id: `demo-request-${index + 1}`,
      refNo: null,
      pickupCity: plan.pickupCity,
      destinationCity: plan.destinationCity,
      customerName: plan.customerName,
      status: plan.status,
      createdAt: atRiyadhHour(date, hour),
    }
  })

  for (let index = 1; index < requests.length; index += 1) {
    if (requests[index].createdAt > requests[index - 1].createdAt) {
      throw new Error("Demo overview requests are out of date order.")
    }
  }

  const customers = 26
  const carriers = 14
  const suspended = 3
  const pendingLicenses = 4
  if (suspended > customers + carriers || pendingLicenses > carriers || moving > inProgress) {
    throw new Error("Demo overview account totals are inconsistent.")
  }

  return {
    customers,
    carriers,
    suspended,
    openRequests,
    inProgress,
    delivered,
    activeTrips: moving,
    pendingLicenses,
    requests,
    trend,
    byStatus,
  }
}
