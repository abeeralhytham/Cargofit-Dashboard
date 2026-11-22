import { describe, expect, it } from "@jest/globals"
import { measurePackages, tripCapacity } from "../capacity"

// A truck with 400 × 200 × 200 cm cargo space = 16 m³, max payload 3000 kg
const truck = {
  cargoLengthCm: 400,
  cargoWidthCm: 200,
  cargoHeightCm: 200,
  maxPayloadKg: 3000,
}

// One package of 1 m³ (100 × 100 × 100 cm)
function cube(quantity: number, weightKg = 100) {
  return { length_cm: 100, width_cm: 100, height_cm: 100, weight_kg: weightKg, quantity }
}

describe("measurePackages", () => {
  it("UT-D01 multiplies volume and weight by quantity", () => {
    const result = measurePackages([
      { length_cm: 50, width_cm: 40, height_cm: 30, weight_kg: 5, quantity: 3 },
      cube(1, 20),
    ])

    expect(result.volumeM3).toBeCloseTo(1.18)
    expect(result.weightKg).toBe(35)
  })
})

describe("tripCapacity", () => {
  it("UT-D02 calculates capacity, fill rate, Cargofit share and own load", () => {
    const result = tripCapacity({
      ...truck,
      availableVolumeM3: 10,
      availableWeightKg: 2000,
      shipments: [{ status: "confirmed", packages: [cube(2)] }],
    })

    expect(result.volume.capacity).toBeCloseTo(16)
    expect(result.volume.booked).toBeCloseTo(2)
    expect(result.volume.fillRate).toBeCloseTo(0.375)
    expect(result.volume.cargofitShare).toBeCloseTo(0.125)
    expect(result.volume.own).toBeCloseTo(4)

    expect(result.weight.capacity).toBe(3000)
    expect(result.weight.booked).toBe(200)
    expect(result.weight.fillRate).toBeCloseTo(1000 / 3000)
    expect(result.weight.own).toBe(800)
  })

  it("UT-D03 counts only confirmed and later shipments as booked", () => {
    const result = tripCapacity({
      ...truck,
      availableVolumeM3: 10,
      availableWeightKg: 2000,
      shipments: [
        { status: "open", packages: [cube(1)] },
        { status: "cancelled", packages: [cube(1)] },
        { status: "picked_up", packages: [cube(1)] },
      ],
    })

    expect(result.volume.booked).toBeCloseTo(1)
    expect(result.volume.cargofitShare).toBeCloseTo(1 / 16)
  })

  it("UT-D04 returns zero rates when capacity is zero", () => {
    const result = tripCapacity({
      cargoLengthCm: 0,
      cargoWidthCm: 0,
      cargoHeightCm: 0,
      maxPayloadKg: 0,
      availableVolumeM3: 0,
      availableWeightKg: 0,
      shipments: [],
    })

    expect(result.volume.fillRate).toBe(0)
    expect(result.volume.cargofitShare).toBe(0)
    expect(result.weight.fillRate).toBe(0)
  })

  it("UT-D05 never returns a negative own load", () => {
    const result = tripCapacity({
      ...truck,
      availableVolumeM3: 15,
      availableWeightKg: 2000,
      shipments: [{ status: "confirmed", packages: [cube(2)] }],
    })

    expect(result.volume.own).toBe(0)
  })

  it("UT-D06 treats a negative available value as zero", () => {
    const result = tripCapacity({
      ...truck,
      availableVolumeM3: -5,
      availableWeightKg: 2000,
      shipments: [],
    })

    expect(result.volume.available).toBe(0)
    expect(result.volume.fillRate).toBe(1)
  })
})