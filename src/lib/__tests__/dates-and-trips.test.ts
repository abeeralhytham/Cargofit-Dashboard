/**
 * @jest-environment node
 */
import { describe, expect, it } from "@jest/globals"
import { inMonth, parseTrip, shiftDate } from "../queries/calendar"
import { riyadhDayStart, riyadhNextDayStart } from "../queries/shipments"
import { addDays, riyadhDayBounds } from "../queries/stats"
import { acceptedShipments } from "../queries/trips"

const parcel = [{ length_cm: 100, width_cm: 100, height_cm: 100, weight_kg: 10, quantity: 1 }]

describe("acceptedShipments", () => {
  it("UT-D44 keeps a shipment only when that offer is the accepted one", () => {
    const result = acceptedShipments([
      { id: "offer-1", request: { status: "confirmed", accepted_offer_id: "offer-1", packages: parcel } },
      {
        id: "offer-2",
        request: [{ status: "picked_up", accepted_offer_id: "offer-2", packages: parcel }],
      },
    ])

    expect(result).toEqual([
      { status: "confirmed", packages: parcel },
      { status: "picked_up", packages: parcel },
    ])
  })

  it("UT-D45 skips a missing request, a different offer, and an empty package list", () => {
    const result = acceptedShipments([
      { id: "offer-3", request: null },
      { id: "offer-4", request: { status: "open", accepted_offer_id: "other", packages: parcel } },
      { id: "offer-5", request: [] },
      {
        id: "offer-6",
        request: [
          { status: "confirmed", accepted_offer_id: "nope", packages: parcel },
          { status: "confirmed", accepted_offer_id: "offer-6", packages: parcel },
        ],
      },
      {
        id: "offer-7",
        request: { status: "delivered", accepted_offer_id: "offer-7", packages: null as unknown as typeof parcel },
      },
    ])

    expect(result).toEqual([{ status: "delivered", packages: [] }])
  })
})

describe("Riyadh day bounds", () => {
  it("UT-D46 turns Riyadh midnight into the matching UTC instant", () => {
    expect(riyadhDayStart("2026-06-15")).toBe("2026-06-14T21:00:00.000Z")
  })

  it("UT-D47 rolls the next Riyadh day across a month and a year", () => {
    expect(riyadhNextDayStart("2026-11-30")).toBe("2026-11-30T21:00:00.000Z")
    expect(riyadhNextDayStart("2026-12-31")).toBe("2026-12-31T21:00:00.000Z")
  })

  it("UT-D48 adds days across a month, a year, and a leap day", () => {
    expect(addDays("2026-06-15", 2)).toBe("2026-06-17")
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01")
    expect(addDays("2026-01-01", -1)).toBe("2025-12-31")
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28")
    expect(addDays("2024-03-01", -1)).toBe("2024-02-29")
  })

  it("UT-D49 bounds one Riyadh day, including New Year's Day", () => {
    expect(riyadhDayBounds("2026-06-15")).toEqual({
      start: "2026-06-14T21:00:00.000Z",
      end: "2026-06-15T21:00:00.000Z",
    })
    expect(riyadhDayBounds("2027-01-01")).toEqual({
      start: "2026-12-31T21:00:00.000Z",
      end: "2027-01-01T21:00:00.000Z",
    })
  })
})

describe("calendar date helpers", () => {
  it("UT-D50 shifts a date across a month and a year", () => {
    expect(shiftDate("2026-06-15", 2)).toBe("2026-06-17")
    expect(shiftDate("2026-12-31", 1)).toBe("2027-01-01")
    expect(shiftDate("2026-01-01", -1)).toBe("2025-12-31")
    expect(shiftDate("2026-03-01", -1)).toBe("2026-02-28")
  })

  it("UT-D51 includes the first day of a month and excludes the first day of the next", () => {
    expect(inMonth("2026-12-01", "2026-12-01", "2027-01-01")).toBe(true)
    expect(inMonth("2026-12-31", "2026-12-01", "2027-01-01")).toBe(true)
    expect(inMonth("2027-01-01", "2026-12-01", "2027-01-01")).toBe(false)
    expect(inMonth("2026-11-30", "2026-12-01", "2027-01-01")).toBe(false)
  })

  it("UT-D52 maps a trip and treats a blank city or arrival as empty", () => {
    expect(
      parseTrip({
        id: "trip-1",
        departure_date: "2026-12-05",
        arrival_date: "2026-12-07",
        status: "active",
        origin_city: "Riyadh",
        destination_city: "Jeddah",
      }),
    ).toEqual({
      id: "trip-1",
      departure: "2026-12-05",
      arrival: "2026-12-07",
      event: {
        id: "trip-1",
        origin: "Riyadh",
        destination: "Jeddah",
        status: "active",
        href: "/trips/trip-1",
      },
    })

    expect(
      parseTrip({
        id: "trip-2",
        departure_date: "2026-12-05",
        arrival_date: "",
        status: "completed",
        origin_city: "  ",
        destination_city: null,
      }),
    ).toMatchObject({
      arrival: null,
      event: { origin: "—", destination: "—" },
    })
  })

  it("UT-D53 returns null when the id, departure, or status is missing", () => {
    expect(parseTrip(null)).toBeNull()
    expect(parseTrip("trip")).toBeNull()
    expect(parseTrip({ departure_date: "2026-12-05", status: "active" })).toBeNull()
    expect(parseTrip({ id: "trip-3", status: "active" })).toBeNull()
    expect(parseTrip({ id: "trip-3", departure_date: "2026-12-05", status: "" })).toBeNull()
  })
})
