/**
 * @jest-environment node
 */
import { describe, expect, it } from "@jest/globals"
import { parseOfferListFilters, offersHref } from "../queries/offers"
import { ilikeTerm as shipmentIlikeTerm } from "../queries/shipments"
import { parseTripListFilters, tripsHref } from "../queries/trips"
import {
  ilikeTerm as userIlikeTerm,
  listPreviewProfiles,
  matchesSearch,
  numberValue,
  pageNumber,
  pageSlice,
  toProfileRow,
  usersPageSize,
  type ProfileListRow,
} from "../queries/users"
import { parseVehicleListFilters, plateTerm, vehiclesHref } from "../queries/vehicles"

function profile(overrides: Partial<ProfileListRow> = {}): ProfileListRow {
  return {
    id: "1",
    full_name: "Sara Alharbi",
    phone: "0500000001",
    role: "customer",
    account_status: "active",
    created_at: "2026-11-01T00:00:00Z",
    license_number: "LIC-1",
    license_verified_at: null,
    ...overrides,
  }
}

function withoutSupabaseEnv(run: () => void) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  delete process.env.NEXT_PUBLIC_SUPABASE_URL
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  try {
    run()
  } finally {
    if (url === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL
    else process.env.NEXT_PUBLIC_SUPABASE_URL = url
    if (key === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = key
  }
}

describe("trip list filters", () => {
  it("UT-D20 keeps a valid trip status and page", () => {
    expect(parseTripListFilters({ status: "active", page: "3" })).toEqual({ status: "active", page: 3 })
    expect(parseTripListFilters({ status: "completed" }).status).toBe("completed")
    expect(parseTripListFilters({ status: "cancelled", page: "1" })).toEqual({ status: "cancelled", page: 1 })
  })

  it("UT-D21 drops an unknown status and a page that is 0, negative, or not an integer", () => {
    expect(parseTripListFilters({ status: "hacked", page: "0" })).toEqual({ status: undefined, page: 1 })
    expect(parseTripListFilters({ status: " active ", page: "-2" })).toEqual({ status: undefined, page: 1 })
    expect(parseTripListFilters({ page: "2.5" }).page).toBe(1)
    expect(parseTripListFilters({}).page).toBe(1)
  })

  it("UT-D22 builds the trips link and omits an empty query", () => {
    expect(tripsHref({ status: "active", page: 1 }, 2)).toBe("/trips?status=active&page=2")
    expect(tripsHref({ status: "completed", page: 1 }, 1)).toBe("/trips?status=completed")
    expect(tripsHref({ page: 1 }, 1)).toBe("/trips")
  })
})

describe("offer list filters", () => {
  it("UT-D23 keeps each offer status and a valid page", () => {
    expect(parseOfferListFilters({ status: "pending", page: "2" })).toEqual({ status: "pending", page: 2 })
    expect(parseOfferListFilters({ status: "accepted" }).status).toBe("accepted")
    expect(parseOfferListFilters({ status: "rejected" }).status).toBe("rejected")
    expect(parseOfferListFilters({ status: "withdrawn" }).status).toBe("withdrawn")
  })

  it("UT-D24 drops an unknown offer status and a page that is 0 or negative", () => {
    expect(parseOfferListFilters({ status: "hacked", page: "0" })).toEqual({ status: undefined, page: 1 })
    expect(parseOfferListFilters({ status: "Pending", page: "-1" })).toEqual({ status: undefined, page: 1 })
    expect(parseOfferListFilters({ page: "abc" }).page).toBe(1)
  })

  it("UT-D25 builds the offers link and omits an empty query", () => {
    expect(offersHref({ status: "accepted", page: 1 }, 4)).toBe("/offers?status=accepted&page=4")
    expect(offersHref({ status: "pending", page: 1 }, 1)).toBe("/offers?status=pending")
    expect(offersHref({ page: 1 }, 1)).toBe("/offers")
  })
})

describe("vehicle list filters", () => {
  it("UT-D26 trims a plate search and keeps a valid page", () => {
    expect(parseVehicleListFilters({ plate: " ABC 123 ", page: "4" })).toEqual({ plate: "ABC 123", page: 4 })
  })

  it("UT-D27 drops a blank plate and a page that is 0 or negative", () => {
    expect(parseVehicleListFilters({ plate: "   ", page: "0" })).toEqual({ plate: undefined, page: 1 })
    expect(parseVehicleListFilters({ plate: "", page: "-3" })).toEqual({ plate: undefined, page: 1 })
    expect(parseVehicleListFilters({}).page).toBe(1)
  })

  it("UT-D28 builds the vehicles link and omits an empty query", () => {
    expect(vehiclesHref({ plate: "ABC 123", page: 1 }, 2)).toBe("/vehicles?plate=ABC+123&page=2")
    expect(vehiclesHref({ plate: "ABC", page: 1 }, 1)).toBe("/vehicles?plate=ABC")
    expect(vehiclesHref({ page: 1 }, 1)).toBe("/vehicles")
  })

  it("UT-D29 strips % _ and \\ from a plate and returns null when nothing remains", () => {
    expect(plateTerm(" ABC 123 ")).toBe("%ABC 123%")
    expect(plateTerm("A%B_C\\D")).toBe("%ABCD%")
    expect(plateTerm("%%%")).toBeNull()
    expect(plateTerm("_")).toBeNull()
    expect(plateTerm("  %_\\  ")).toBeNull()
  })
})

describe("search terms", () => {
  it("UT-D30 wraps a shipment city and strips wildcard characters", () => {
    expect(shipmentIlikeTerm("Jeddah")).toBe('"%Jeddah%"')
    expect(shipmentIlikeTerm("  Riyadh%_  ")).toBe('"%Riyadh%"')
    expect(shipmentIlikeTerm('A,B.(C)*D\\E"F')).toBe('"%ABCDEF%"')
  })

  it("UT-D31 returns null when a shipment search is only wildcards or punctuation", () => {
    expect(shipmentIlikeTerm("%")).toBeNull()
    expect(shipmentIlikeTerm("_")).toBeNull()
    expect(shipmentIlikeTerm("  ,().*\\%\"  ")).toBeNull()
    expect(shipmentIlikeTerm("")).toBeNull()
  })

  it("UT-D32 wraps a user search the same way and strips % and _", () => {
    expect(userIlikeTerm("ali")).toBe('"%ali%"')
    expect(userIlikeTerm("  a%b_c  ")).toBe('"%abc%"')
    expect(userIlikeTerm("%_")).toBeNull()
    expect(userIlikeTerm("   ")).toBeNull()
  })
})

describe("profile helpers", () => {
  it("UT-D33 matches a name or phone without caring about case", () => {
    expect(matchesSearch(profile(), "ALHARBI")).toBe(true)
    expect(matchesSearch(profile({ full_name: null }), "0500000001")).toBe(true)
    expect(matchesSearch(profile({ phone: null }), "sara")).toBe(true)
  })

  it("UT-D34 does not treat % as a wildcard and misses a null name and phone", () => {
    expect(matchesSearch(profile(), "sara%")).toBe(false)
    expect(matchesSearch(profile(), "nomatch")).toBe(false)
    expect(matchesSearch(profile({ full_name: null, phone: null }), "sara")).toBe(false)
  })

  it("UT-D35 returns one page of rows and the short last page", () => {
    const rows = Array.from({ length: usersPageSize + 5 }, (_, index) => index)
    expect(pageSlice(rows, 1)).toEqual(rows.slice(0, usersPageSize))
    expect(pageSlice(rows, 2)).toEqual(rows.slice(usersPageSize))
  })

  it("UT-D36 returns no rows for page 0 or a page past the end", () => {
    const rows = Array.from({ length: 5 }, (_, index) => index)
    expect(pageSlice(rows, 0)).toEqual([])
    expect(pageSlice(rows, -1)).toEqual([])
    expect(pageSlice(rows, 2)).toEqual([])
  })

  it("UT-D37 keeps a positive page and falls back for 0, negative, and junk", () => {
    expect(pageNumber("2")).toBe(2)
    expect(pageNumber(" 4 ")).toBe(4)
    expect(pageNumber("0")).toBe(1)
    expect(pageNumber("-3")).toBe(1)
    expect(pageNumber("2.5")).toBe(1)
    expect(pageNumber("abc")).toBe(1)
    expect(pageNumber(undefined)).toBe(1)
  })

  it("UT-D38 filters preview profiles by role and search when Supabase env values are missing", () => {
    withoutSupabaseEnv(() => {
      const carriers = listPreviewProfiles({ role: "carrier", page: 1 })
      expect(carriers.count).toBe(10)
      expect(carriers.rows.every((row) => row.role === "carrier")).toBe(true)

      const byName = listPreviewProfiles({ search: "ALHARBI", page: 1 })
      expect(byName.count).toBe(1)
      expect(byName.rows[0]?.full_name).toBe("Preview Customer — Sara Alharbi")

      const byPhone = listPreviewProfiles({ search: "0003", page: 1 })
      expect(byPhone.rows.map((row) => row.full_name)).toEqual(["Preview Carrier — Omar Alqahtani"])
      expect(byPhone.activeShipments[byPhone.rows[0].id]).toBe(2)
    })
  })

  it("UT-D39 pages the preview list and returns nobody for a pending licence", () => {
    withoutSupabaseEnv(() => {
      const pageTwo = listPreviewProfiles({ page: 2 })
      expect(pageTwo.count).toBe(25)
      expect(pageTwo.rows).toHaveLength(5)
      expect(pageTwo.rows[0]?.id).toBe("preview-user-21")
      expect(pageTwo.rows[4]?.id).toBe("preview-user-25")

      const suspendedCustomers = listPreviewProfiles({ role: "customer", accountStatus: "suspended", page: 1 })
      expect(suspendedCustomers.rows.map((row) => row.full_name)).toEqual(["Preview Customer — Nora Alsaleh"])

      const pending = listPreviewProfiles({ pendingLicence: true, page: 1 })
      expect(pending).toEqual({ rows: [], count: 0, activeShipments: {} })

      expect(listPreviewProfiles({ search: "%", page: 1 }).count).toBe(0)
    })
  })

  it("UT-D40 refuses preview profiles when the Supabase env values are set", () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    process.env.NEXT_PUBLIC_SUPABASE_URL = url || "https://example.supabase.co"
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = key || "anon-key"
    try {
      expect(() => listPreviewProfiles({ page: 1 })).toThrow("Preview profiles are not available.")
    } finally {
      if (url === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL
      else process.env.NEXT_PUBLIC_SUPABASE_URL = url
      if (key === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = key
    }
  })

  it("UT-D41 accepts finite numbers and numeric strings, and rejects junk", () => {
    expect(numberValue(12)).toBe(12)
    expect(numberValue(0)).toBe(0)
    expect(numberValue("15.5")).toBe(15.5)
    expect(numberValue(" 20 ")).toBe(20)
    expect(numberValue("")).toBeNull()
    expect(numberValue("   ")).toBeNull()
    expect(numberValue("abc")).toBeNull()
    expect(numberValue(Number.NaN)).toBeNull()
    expect(numberValue(Number.POSITIVE_INFINITY)).toBeNull()
    expect(numberValue(null)).toBeNull()
  })

  it("UT-D42 maps a profile row and clears a blank licence number", () => {
    expect(
      toProfileRow({
        id: "user-1",
        full_name: "Sara",
        phone: "050",
        role: "carrier",
        account_status: "active",
        created_at: "2026-11-01T00:00:00Z",
        license_number: "  LIC-9  ",
        license_verified_at: "2026-11-20T10:00:00Z",
      }),
    ).toEqual({
      id: "user-1",
      full_name: "Sara",
      phone: "050",
      role: "carrier",
      account_status: "active",
      created_at: "2026-11-01T00:00:00Z",
      license_number: "  LIC-9  ",
      license_verified_at: "2026-11-20T10:00:00Z",
    })

    expect(
      toProfileRow({
        id: "user-2",
        role: "customer",
        account_status: "suspended",
        created_at: "2026-11-02T00:00:00Z",
        license_number: "   ",
        phone: 550,
      }),
    ).toEqual({
      id: "user-2",
      full_name: null,
      phone: null,
      role: "customer",
      account_status: "suspended",
      created_at: "2026-11-02T00:00:00Z",
      license_number: null,
      license_verified_at: null,
    })
  })

  it("UT-D43 throws when a profile row is missing, has no id, or has an unknown role", () => {
    expect(() => toProfileRow(null)).toThrow("Unexpected profile row.")
    expect(() => toProfileRow("user")).toThrow("Unexpected profile row.")
    expect(() =>
      toProfileRow({
        created_at: "2026-11-01T00:00:00Z",
        role: "customer",
        account_status: "active",
      }),
    ).toThrow("Unexpected profile row.")
    expect(() =>
      toProfileRow({
        id: "user-1",
        created_at: "2026-11-01T00:00:00Z",
        role: "superadmin",
        account_status: "active",
      }),
    ).toThrow("Unexpected profile row.")
    expect(() =>
      toProfileRow({
        id: "user-1",
        created_at: "2026-11-01T00:00:00Z",
        role: "customer",
        account_status: "banned",
      }),
    ).toThrow("Unexpected profile row.")
  })
})
