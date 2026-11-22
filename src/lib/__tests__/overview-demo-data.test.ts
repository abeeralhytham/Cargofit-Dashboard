/**
 * @jest-environment node
 */
import { describe, expect, it } from "@jest/globals"
import { addDays, allocateStatuses, atRiyadhHour, buildDemoOverview, dailyVolume } from "../overview-demo-data"

describe("demo overview dates", () => {
  it("UT-D86 adds days across a month, a year, and a leap day", () => {
    expect(addDays("2026-06-15", 2)).toBe("2026-06-17")
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01")
    expect(addDays("2026-01-01", -1)).toBe("2025-12-31")
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28")
    expect(addDays("2024-03-01", -1)).toBe("2024-02-29")
  })

  it("UT-D87 turns a Riyadh hour into UTC, including midnight", () => {
    expect(atRiyadhHour("2026-06-15", 17)).toBe("2026-06-15T14:00:00.000Z")
    expect(atRiyadhHour("2026-06-15", 8)).toBe("2026-06-15T05:00:00.000Z")
    expect(atRiyadhHour("2026-01-01", 0)).toBe("2025-12-31T21:00:00.000Z")
  })
})

describe("demo overview totals", () => {
  it("UT-D88 keeps Friday and Saturday quieter than a weekday", () => {
    expect(dailyVolume("2026-06-05", 0)).toBe(2)
    expect(dailyVolume("2026-06-06", 0)).toBe(1)
    expect(dailyVolume("2026-06-01", 0)).toBe(4)
    expect(dailyVolume("2026-06-05", 2)).toBeLessThan(dailyVolume("2026-06-03", 2))
    expect(dailyVolume("2026-06-01", 8)).toBe(dailyVolume("2026-06-01", 0))
  })

  it("UT-D89 splits a total across every status without losing a shipment", () => {
    expect(allocateStatuses(100)).toEqual([
      { status: "open", count: 14 },
      { status: "offered", count: 10 },
      { status: "confirmed", count: 8 },
      { status: "picked_up", count: 6 },
      { status: "in_transit", count: 7 },
      { status: "delivered", count: 40 },
      { status: "cancelled", count: 15 },
    ])

    const small = allocateStatuses(10)
    expect(small.reduce((sum, item) => sum + item.count, 0)).toBe(10)
    expect(small.map((item) => item.status)).toEqual([
      "open",
      "offered",
      "confirmed",
      "picked_up",
      "in_transit",
      "delivered",
      "cancelled",
    ])
    expect(small.every((item) => item.count >= 1)).toBe(true)
  })

  it("UT-D90 builds 30 consistent days that end on the given date", () => {
    const overview = buildDemoOverview("2026-01-01")

    expect(overview.trend).toHaveLength(30)
    expect(overview.trend[0]?.date).toBe("2025-12-03")
    expect(overview.trend.at(-1)?.date).toBe("2026-01-01")
    const trendTotal = overview.trend.reduce((sum, point) => sum + point.count, 0)
    const statusTotal = overview.byStatus.reduce((sum, item) => sum + item.count, 0)
    expect(statusTotal).toBe(trendTotal)
    expect(overview.byStatus.map((item) => item.status)).toEqual([
      "open",
      "offered",
      "confirmed",
      "picked_up",
      "in_transit",
      "delivered",
      "cancelled",
    ])
    expect(overview.byStatus.every((item) => item.count >= 1)).toBe(true)
    expect(overview.requests.map((request) => request.createdAt)).toEqual(
      [...overview.requests.map((request) => request.createdAt)].sort((a, b) => (a < b ? 1 : -1)),
    )
    expect(overview.customers).toBe(26)
    expect(overview.carriers).toBe(14)
    expect(overview.suspended).toBe(3)
    expect(overview.pendingLicenses).toBe(4)
    expect(overview.activeTrips).toBeLessThanOrEqual(overview.inProgress)
  })

  it("UT-D91 rejects a date that is not YYYY-MM-DD", () => {
    expect(() => buildDemoOverview("not-a-date")).toThrow("Demo overview date is invalid.")
    expect(() => buildDemoOverview("")).toThrow("Demo overview date is invalid.")
    expect(() => buildDemoOverview("2026-6-01")).toThrow("Demo overview date is invalid.")
  })
})
