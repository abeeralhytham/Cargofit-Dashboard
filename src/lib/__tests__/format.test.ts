import { describe, expect, it } from "@jest/globals"
import { formatDate, formatDimensions, formatKg, formatSAR, formatShipmentRef, formatVolume } from "../format"

describe("formatDate", () => {
  it("UT-D07 formats a date-only value without shifting the day", () => {
    expect(formatDate("2026-12-05")).toBe("5 Dec 2026")
  })

  it("UT-D08 shows a timestamp in Riyadh time (UTC+3)", () => {
    const text = formatDate("2026-12-05T12:00:00Z")
    expect(text).toContain("5 Dec 2026")
    expect(text).toContain("15:00")
  })

  it("UT-D09 returns a dash for empty or invalid values", () => {
    expect(formatDate(null)).toBe("—")
    expect(formatDate("")).toBe("—")
    expect(formatDate("not a date")).toBe("—")
  })
})

describe("formatSAR", () => {
  it("UT-D10 formats numbers and numeric strings as Saudi riyal", () => {
    expect(formatSAR(620)).toMatch(/SAR\s620\.00/)
    expect(formatSAR("150")).toMatch(/SAR\s150\.00/)
  })

  it("UT-D11 returns a dash for an invalid price", () => {
    expect(formatSAR("abc")).toBe("—")
    expect(formatSAR(undefined)).toBe("—")
  })
})

describe("formatKg, formatVolume and formatDimensions", () => {
  it("UT-D12 rounds weight and volume and adds the unit", () => {
    expect(formatKg(12.345)).toBe("12.3 kg")
    expect(formatVolume(0.008)).toBe("0.008 m³")
    expect(formatVolume(null)).toBe("—")
  })

  it("UT-D13 formats package dimensions in centimetres", () => {
    expect(formatDimensions(20, 30, 40)).toBe("20 × 30 × 40 cm")
  })
})

describe("formatShipmentRef", () => {
  it("UT-D96 pads the shipment number to 6 digits", () => {
    expect(formatShipmentRef(42)).toBe("CF-000042")
    expect(formatShipmentRef("42")).toBe("CF-000042")
    expect(formatShipmentRef(1000000)).toBe("CF-1000000")
  })

  it("UT-D97 returns a dash when the reference is missing", () => {
    expect(formatShipmentRef(null)).toBe("—")
    expect(formatShipmentRef(undefined)).toBe("—")
    expect(formatShipmentRef("")).toBe("—")
  })
})