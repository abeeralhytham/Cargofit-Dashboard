/**
 * @jest-environment node
 */
import { describe, expect, it } from "@jest/globals"
import { friendlyError, isUuid } from "@/app/(dashboard)/shipments/[id]/action-helpers"
import { isWeakPassword } from "@/app/(dashboard)/settings/password-helpers"
import { mapLicenseError } from "@/app/(dashboard)/users/[id]/action-helpers"
import { en } from "@/lib/i18n/en"
import { isPublicPath } from "@/proxy"

const cancel = en.pages.shipmentDetails.cancelErrors

describe("isPublicPath", () => {
  it("UT-D64 treats the login page and the sign-out route as public", () => {
    expect(isPublicPath("/login")).toBe(true)
    expect(isPublicPath("/auth/sign-out")).toBe(true)
    expect(isPublicPath("/auth/sign-out/callback")).toBe(true)
  })

  it("UT-D65 keeps dashboard paths, other auth paths, and a lookalike login path private", () => {
    expect(isPublicPath("/shipments")).toBe(false)
    expect(isPublicPath("/auth/preview")).toBe(false)
    expect(isPublicPath("/login/extra")).toBe(false)
    expect(isPublicPath("/Login")).toBe(false)
    expect(isPublicPath("")).toBe(false)
  })
})

describe("shipment action helpers", () => {
  it("UT-D66 accepts a hexadecimal UUID in either case", () => {
    expect(isUuid("123e4567-e89b-12d3-a456-426614174000")).toBe(true)
    expect(isUuid("123E4567-E89B-12D3-A456-426614174000")).toBe(true)
    expect(isUuid("aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee")).toBe(true)
  })

  it("UT-D67 rejects a UUID that is short, undashed, or padded", () => {
    expect(isUuid("")).toBe(false)
    expect(isUuid("123e4567e89b12d3a456426614174000")).toBe(false)
    expect(isUuid("123e4567-e89b-12d3-a456-42661417400")).toBe(false)
    expect(isUuid("123e4567-e89b-12d3-a456-426614174000 ")).toBe(false)
    expect(isUuid("zzzzzzzz-zzzz-zzzz-zzzz-zzzzzzzzzzzz")).toBe(false)
  })

  it("UT-D68 maps a known database phrase inside a longer message", () => {
    const known = {
      "Request not found": cancel.notFound,
      "The shipment has already been picked up": cancel.pickedUp,
      "Not allowed": cancel.notAllowed,
    }
    expect(friendlyError("ERROR: Request not found (P0001)", known)).toBe(cancel.notFound)
    expect(friendlyError("The shipment has already been picked up", known)).toBe(cancel.pickedUp)
  })

  it("UT-D69 keeps an unknown message and uses the first matching phrase", () => {
    const known = {
      "Request not found": cancel.notFound,
      "Not allowed": cancel.notAllowed,
    }
    expect(friendlyError("database is down", known)).toBe("database is down")
    expect(friendlyError("Not allowed: Request not found", known)).toBe(cancel.notFound)
    expect(friendlyError("Not allowed", known)).toBe(cancel.notAllowed)
  })
})

describe("licence and password errors", () => {
  it("UT-D70 maps the carrier, missing-user, and not-allowed licence errors", () => {
    expect(mapLicenseError("Only a carrier with a licence number can be verified")).toBe("notCarrier")
    expect(mapLicenseError("ERROR: User not found")).toBe("notFound")
    expect(mapLicenseError("Not allowed")).toBe("notAllowed")
  })

  it("UT-D71 returns failed for an unknown licence error and prefers the earlier phrase", () => {
    expect(mapLicenseError("")).toBe("failed")
    expect(mapLicenseError("something else went wrong")).toBe("failed")
    expect(mapLicenseError("User not found. Not allowed")).toBe("notFound")
  })

  it("UT-D72 detects a weak password from the code or the error name", () => {
    expect(isWeakPassword({ code: "weak_password" })).toBe(true)
    expect(isWeakPassword({ name: "AuthWeakPasswordError" })).toBe(true)
    expect(isWeakPassword({ code: "other", name: "AuthWeakPasswordError" })).toBe(true)
  })

  it("UT-D73 rejects a missing error, a string, and a different password error", () => {
    expect(isWeakPassword(null)).toBe(false)
    expect(isWeakPassword(undefined)).toBe(false)
    expect(isWeakPassword("weak_password")).toBe(false)
    expect(isWeakPassword({})).toBe(false)
    expect(isWeakPassword({ code: "WEAK_PASSWORD" })).toBe(false)
    expect(isWeakPassword({ name: "AuthApiError" })).toBe(false)
  })
})
