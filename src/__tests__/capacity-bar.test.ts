import { describe, expect, it } from "@jest/globals"
import { formatCapacityShare, widths } from "@/components/trips/capacity-bar"
import type { CapacityAxis } from "@/lib/capacity"

function axis(values: Pick<CapacityAxis, "capacity" | "own" | "booked" | "available">): CapacityAxis {
  return { fillRate: 0, cargofitShare: 0, ...values }
}

function digits(value: string) {
  return value.replace(/\s/g, "")
}

describe("formatCapacityShare", () => {
  it("UT-D54 formats a share as a rounded percent", () => {
    expect(digits(formatCapacityShare(0.5))).toBe("50%")
    expect(digits(formatCapacityShare(0.375))).toBe("38%")
    expect(digits(formatCapacityShare(1))).toBe("100%")
  })

  it("UT-D55 treats zero, a negative rate, and a non-finite rate as 0%", () => {
    const zero = formatCapacityShare(0)
    expect(digits(zero)).toBe("0%")
    expect(formatCapacityShare(-0.4)).toBe(zero)
    expect(formatCapacityShare(Number.NaN)).toBe(zero)
    expect(formatCapacityShare(Number.POSITIVE_INFINITY)).toBe(zero)
  })
})

describe("widths", () => {
  it("UT-D56 splits own load, booked cargo, and empty space", () => {
    expect(widths(axis({ capacity: 16, own: 4, booked: 2, available: 10 }))).toEqual({
      own: 25,
      booked: 12.5,
      empty: 62.5,
    })
  })

  it("UT-D57 scales an overbooked trip back to 100% and returns zeros when capacity is 0", () => {
    const overbooked = widths(axis({ capacity: 10, own: 0, booked: 8, available: 6 }))
    expect(overbooked.own).toBeCloseTo(0)
    expect(overbooked.booked).toBeCloseTo((80 * 100) / 140)
    expect(overbooked.empty).toBeCloseTo((60 * 100) / 140)
    expect(overbooked.own + overbooked.booked + overbooked.empty).toBeCloseTo(100)

    expect(widths(axis({ capacity: 0, own: 1, booked: 5, available: 5 }))).toEqual({
      own: 0,
      booked: 0,
      empty: 0,
    })
    expect(widths(axis({ capacity: -1, own: 1, booked: 1, available: 1 }))).toEqual({
      own: 0,
      booked: 0,
      empty: 0,
    })
  })
})
