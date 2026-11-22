/**
 * Trip capacity. Both trips pages call tripCapacity.
 *
 * Volume m³ = cargo_length_cm × cargo_width_cm × cargo_height_cm / 1,000,000.
 * Weight kg = max_payload_kg.
 * Booked = packages on this trip's accepted shipments in
 * confirmed, picked_up, in_transit, or delivered.
 * Own load = capacity − booked − available, never below 0.
 * Fill rate = (capacity − available) / capacity.
 * Cargofit share = booked / capacity.
 */

const bookedStatuses = new Set(["confirmed", "picked_up", "in_transit", "delivered"])

export type CapacityPackage = {
  length_cm: number
  width_cm: number
  height_cm: number
  weight_kg: number
  quantity: number
}

export type CapacityShipment = {
  status: string
  packages: CapacityPackage[]
}

export type CapacityAxis = {
  capacity: number
  booked: number
  available: number
  own: number
  fillRate: number
  cargofitShare: number
}

export type TripCapacity = {
  volume: CapacityAxis
  weight: CapacityAxis
}

export function measurePackages(packages: CapacityPackage[]) {
  let volumeM3 = 0
  let weightKg = 0
  for (const item of packages) {
    volumeM3 += (item.length_cm * item.width_cm * item.height_cm * item.quantity) / 1_000_000
    weightKg += item.weight_kg * item.quantity
  }
  return { volumeM3, weightKg }
}

function axis(capacity: number, booked: number, available: number): CapacityAxis {
  const safeCapacity = Number.isFinite(capacity) ? Math.max(0, capacity) : 0
  const safeBooked = Number.isFinite(booked) ? Math.max(0, booked) : 0
  const safeAvailable = Number.isFinite(available) ? Math.max(0, available) : 0
  return {
    capacity: safeCapacity,
    booked: safeBooked,
    available: safeAvailable,
    own: Math.max(0, safeCapacity - safeBooked - safeAvailable),
    fillRate: safeCapacity > 0 ? (safeCapacity - safeAvailable) / safeCapacity : 0,
    cargofitShare: safeCapacity > 0 ? safeBooked / safeCapacity : 0,
  }
}

export function tripCapacity(input: {
  cargoLengthCm: number
  cargoWidthCm: number
  cargoHeightCm: number
  maxPayloadKg: number
  availableVolumeM3: number
  availableWeightKg: number
  shipments: CapacityShipment[]
}): TripCapacity {
  let bookedVolume = 0
  let bookedWeight = 0
  for (const shipment of input.shipments) {
    if (!bookedStatuses.has(shipment.status)) continue
    const cargo = measurePackages(shipment.packages)
    bookedVolume += cargo.volumeM3
    bookedWeight += cargo.weightKg
  }

  return {
    volume: axis(
      (input.cargoLengthCm * input.cargoWidthCm * input.cargoHeightCm) / 1_000_000,
      bookedVolume,
      input.availableVolumeM3,
    ),
    weight: axis(input.maxPayloadKg, bookedWeight, input.availableWeightKg),
  }
}
