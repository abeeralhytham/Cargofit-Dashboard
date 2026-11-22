/**
 * @jest-environment node
 */
import { describe, expect, it } from "@jest/globals"
import { monthRange, riyadhDateKey } from "../queries/calendar"
import { parseShipmentListFilters, shipmentsHref } from "../queries/shipments"
import { isPendingLicence, parseProfileListFilters, type ProfileListRow } from "../queries/users"

function carrier(overrides: Partial<ProfileListRow>): ProfileListRow {
  return {
    id: "1",
    full_name: "Test Carrier",
    phone: "0500000000",
    role: "carrier",
    account_status: "active",
    created_at: "2026-11-01T00:00:00Z",
    license_number: "LIC-123",
    license_verified_at: null,
    ...overrides,
  }
}

describe("parseShipmentListFilters", () => {
  it("UT-D14 keeps valid filters from the URL", () => {
    expect(
      parseShipmentListFilters({ status: "confirmed", from: "2026-12-01", to: "2026-12-31", city: " Jeddah ", page: "2" }),
    ).toEqual({ status: "confirmed", from: "2026-12-01", to: "2026-12-31", city: "Jeddah", page: 2 })
  })

  it("UT-D15 ignores invalid status, dates, city and page", () => {
    expect(
      parseShipmentListFilters({ status: "hacked", from: "2026-02-30", to: "31-12-2026", city: "   ", page: "-1" }),
    ).toEqual({ status: undefined, from: undefined, to: undefined, city: undefined, page: 1 })
  })

  it("UT-D16 builds the shipments list link from the filters", () => {
    expect(shipmentsHref({ status: "open", city: "Jeddah", page: 1 }, 3)).toBe("/shipments?status=open&city=Jeddah&page=3")
    expect(shipmentsHref({ page: 1 }, 1)).toBe("/shipments")
  })
})

describe("users filters and licence status", () => {
  it("UT-D17 reads user filters and ignores an unknown role", () => {
    expect(
      parseProfileListFilters({ role: "carrier", status: "suspended", q: " ali ", licence: "pending", page: "abc" }),
    ).toEqual({ role: "carrier", accountStatus: "suspended", search: "ali", pendingLicence: true, page: 1 })
    expect(parseProfileListFilters({ role: "superadmin" }).role).toBeUndefined()
  })

  it("UT-D18 marks only carriers with an unverified licence number as pending", () => {
    expect(isPendingLicence(carrier({}))).toBe(true)
    expect(isPendingLicence(carrier({ license_verified_at: "2026-11-20T10:00:00Z" }))).toBe(false)
    expect(isPendingLicence(carrier({ license_number: "  " }))).toBe(false)
    expect(isPendingLicence(carrier({ role: "customer" }))).toBe(false)
  })
})

describe("calendar dates", () => {
  it("UT-D19 builds month ranges and Riyadh day keys", () => {
    expect(monthRange(2026, 12)).toEqual({ start: "2026-12-01", end: "2027-01-01" })
    expect(riyadhDateKey("2026-12-31T22:30:00Z")).toBe("2027-01-01")
  })
})