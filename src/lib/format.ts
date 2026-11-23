const dateTimeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Riyadh",
  dateStyle: "medium",
  timeStyle: "short",
})

const dateOnlyFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Riyadh",
  dateStyle: "medium",
})

const sarFormat = new Intl.NumberFormat("en-SA", {
  style: "currency",
  currency: "SAR",
})

const empty = "—"

/** Formats a timestamptz, or a date-only string (YYYY-MM-DD), in Asia/Riyadh. */
export function formatDate(value: string | Date | null | undefined) {
  if (value == null || value === "") return empty

  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number)
    return dateOnlyFormat.format(new Date(Date.UTC(year, month - 1, day, 12)))
  }

  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return empty
  return dateTimeFormat.format(date)
}

/** Formats a price_sar value as Saudi riyal. */
export function formatSAR(value: number | string | null | undefined) {
  if (value == null || value === "") return empty
  const amount = typeof value === "number" ? value : Number(value)
  if (Number.isNaN(amount)) return empty
  return sarFormat.format(amount)
}

const kgFormat = new Intl.NumberFormat("en-GB", {
  maximumFractionDigits: 1,
  minimumFractionDigits: 0,
})

const volumeFormat = new Intl.NumberFormat("en-GB", {
  maximumFractionDigits: 3,
  minimumFractionDigits: 0,
})

function formatAmount(
  value: number | string | null | undefined,
  format: Intl.NumberFormat,
  unit: string,
) {
  if (value == null || value === "") return empty
  const amount = typeof value === "number" ? value : Number(value)
  if (Number.isNaN(amount)) return empty
  return `${format.format(amount)} ${unit}`
}

/** Formats a weight. The schema stores package and cargo weights in kilograms. */
export function formatKg(value: number | string | null | undefined) {
  return formatAmount(value, kgFormat, "kg")
}

/** Formats a volume in cubic metres. */
export function formatVolume(value: number | string | null | undefined) {
  return formatAmount(value, volumeFormat, "m³")
}

/** Formats cargo or package size. The schema stores these lengths in centimetres. */
export function formatDimensions(
  lengthCm: number | string,
  widthCm: number | string,
  heightCm: number | string,
) {
  return `${lengthCm} × ${widthCm} × ${heightCm} cm`
}

/** Formats shipment_requests.ref_no as CF- plus the number padded to 6 digits. */
export function formatShipmentRef(refNo: number | string | null | undefined) {
  if (refNo == null || (typeof refNo === "string" && refNo.trim() === "")) return empty
  const value = typeof refNo === "number" ? refNo : Number(refNo)
  if (!Number.isFinite(value) || value < 0) return empty
  return `CF-${String(Math.trunc(value)).padStart(6, "0")}`
}
