/**
 * @jest-environment node
 */
import { describe, expect, it } from "@jest/globals"
import { calendarHref, monthCells, parseMonth, parseView, shiftMonth } from "@/app/(dashboard)/calendar/page-helpers"
import { detailsHref, parseTab, tabHref, type Pages } from "@/app/(dashboard)/users/[id]/page-helpers"
import { usersHref } from "@/app/(dashboard)/users/page-helpers"
import { isActivePath, titleForPath } from "@/components/layout/nav-items"

const pages: Pages = { requests: 1, vehicles: 1, trips: 1, offers: 1 }

describe("navigation", () => {
  it("UT-D74 matches a path exactly at the root and by prefix elsewhere", () => {
    expect(isActivePath("/", "/")).toBe(true)
    expect(isActivePath("/users", "/")).toBe(false)
    expect(isActivePath("/users", "/users")).toBe(true)
    expect(isActivePath("/users/abc", "/users")).toBe(true)
    expect(isActivePath("/users-extra", "/users")).toBe(false)
    expect(isActivePath("/shipments", "/users")).toBe(false)
  })

  it("UT-D75 uses a detail title, then a nav title, then the brand name", () => {
    expect(titleForPath("/users/abc")).toBe("User")
    expect(titleForPath("/shipments/abc")).toBe("Shipment")
    expect(titleForPath("/trips/abc")).toBe("Trip")
    expect(titleForPath("/users")).toBe("Users")
    expect(titleForPath("/")).toBe("Overview")
    expect(titleForPath("/calendar")).toBe("Calendar")
    expect(titleForPath("/unknown")).toBe("Cargofit")
  })
})

describe("users links", () => {
  it("UT-D76 builds the users link from role, status, licence, and search", () => {
    expect(
      usersHref({ role: "carrier", accountStatus: "suspended", pendingLicence: true, search: "ali", page: 1 }, 3),
    ).toBe("/users?role=carrier&status=suspended&licence=pending&q=ali&page=3")
  })

  it("UT-D77 omits an empty users query and encodes a space in the search", () => {
    expect(usersHref({ page: 1 }, 1)).toBe("/users")
    expect(usersHref({ role: "customer", page: 1 }, 1)).toBe("/users?role=customer")
    expect(usersHref({ search: "sara ali", page: 1 }, 2)).toBe("/users?q=sara+ali&page=2")
  })

  it("UT-D78 keeps a known carrier tab and falls back to overview", () => {
    expect(parseTab("vehicles")).toBe("vehicles")
    expect(parseTab("trips")).toBe("trips")
    expect(parseTab("license")).toBe("license")
    expect(parseTab("overview")).toBe("overview")
    expect(parseTab(undefined)).toBe("overview")
    expect(parseTab("")).toBe("overview")
    expect(parseTab("Vehicles")).toBe("overview")
    expect(parseTab("offers")).toBe("overview")
  })

  it("UT-D79 changes one page and keeps the other pages and the tab", () => {
    expect(detailsHref("user-1", "requests", 2, pages)).toBe("/users/user-1?requests=2")
    expect(detailsHref("user-1", "offers", 3, { ...pages, requests: 4 }, "trips")).toBe(
      "/users/user-1?tab=trips&requests=4&offers=3",
    )
    expect(detailsHref("user-1", "vehicles", 1, pages, "overview")).toBe("/users/user-1")
    expect(detailsHref("user-1", "trips", 0, pages)).toBe("/users/user-1")
  })

  it("UT-D80 switches the tab and keeps pages above 1", () => {
    expect(tabHref("user-1", "overview", pages)).toBe("/users/user-1")
    expect(tabHref("user-1", "license", { ...pages, vehicles: 2, offers: 5 })).toBe(
      "/users/user-1?tab=license&vehicles=2&offers=5",
    )
  })
})

describe("calendar links", () => {
  it("UT-D81 reads a month inside 2000–2100 and rejects anything else", () => {
    expect(parseMonth("2026-12")).toEqual({ year: 2026, month: 12 })
    expect(parseMonth("2000-01")).toEqual({ year: 2000, month: 1 })
    expect(parseMonth("2100-12")).toEqual({ year: 2100, month: 12 })
    expect(parseMonth("1999-12")).toBeNull()
    expect(parseMonth("2101-01")).toBeNull()
    expect(parseMonth("2026-00")).toBeNull()
    expect(parseMonth("2026-13")).toBeNull()
    expect(parseMonth("2026-1")).toBeNull()
    expect(parseMonth(undefined)).toBeNull()
    expect(parseMonth("")).toBeNull()
  })

  it("UT-D82 shifts a month across a year in both directions", () => {
    expect(shiftMonth(2026, 6, 0)).toEqual({ year: 2026, month: 6 })
    expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 })
    expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 })
    expect(shiftMonth(2026, 3, -3)).toEqual({ year: 2025, month: 12 })
  })

  it("UT-D83 keeps a calendar view and treats anything else as all", () => {
    expect(parseView("shipment")).toBe("shipment")
    expect(parseView("departure")).toBe("departure")
    expect(parseView("arrival")).toBe("arrival")
    expect(parseView("all")).toBe("all")
    expect(parseView(undefined)).toBe("all")
    expect(parseView("Shipments")).toBe("all")
    expect(parseView("")).toBe("all")
  })

  it("UT-D84 builds the calendar link and pads the month", () => {
    expect(calendarHref(null, "all")).toBe("/calendar")
    expect(calendarHref({ year: 2026, month: 12 }, "all")).toBe("/calendar?month=2026-12")
    expect(calendarHref({ year: 2026, month: 1 }, "shipment")).toBe("/calendar?month=2026-01&view=shipment")
    expect(calendarHref(null, "departure")).toBe("/calendar?view=departure")
  })

  it("UT-D85 starts the grid on Monday and pads a Sunday and a short month", () => {
    const december = monthCells(2026, 12)
    expect(december.length % 7).toBe(0)
    expect(december[0]).toBeNull()
    expect(december[1]).toBe("2026-12-01")
    expect(december[31]).toBe("2026-12-31")

    const june = monthCells(2026, 6)
    expect(june[0]).toBe("2026-06-01")
    expect(june[29]).toBe("2026-06-30")
    expect(june.at(-1)).toBeNull()

    const february = monthCells(2026, 2)
    expect(february.slice(0, 6)).toEqual([null, null, null, null, null, null])
    expect(february[6]).toBe("2026-02-01")
    expect(february[33]).toBe("2026-02-28")

    const leap = monthCells(2024, 2)
    expect(leap[3]).toBe("2024-02-01")
    expect(leap[31]).toBe("2024-02-29")
  })
})
