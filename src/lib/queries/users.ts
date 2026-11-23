/**
 * Users reads.
 *
 * Teammates: put read-only queries for public.profiles here.
 * Mutations stay at the call site as supabase.rpc
 * ("active_shipment_count" and "set_account_status").
 * Paginate lists with .range() — 20 rows per page.
 *
 * The list selects id, full_name, phone, role, account_status, created_at,
 * license_number, and license_verified_at.
 * Detail reads also select the real profile license columns. There is no
 * separate license table and no license status enum.
 */

import { isPreviewAllowed } from "@/lib/preview"
import { createClient } from "@/lib/supabase/server"

export const usersPageSize = 20

export const userRoles = ["customer", "carrier", "admin"] as const
export const accountStatuses = ["active", "suspended"] as const

export type UserRole = (typeof userRoles)[number]
export type AccountStatus = (typeof accountStatuses)[number]

export type ProfileListFilters = {
  role?: UserRole
  accountStatus?: AccountStatus
  search?: string
  pendingLicence?: boolean
  page: number
}

export type ProfileListRow = {
  id: string
  full_name: string | null
  phone: string | null
  role: UserRole
  account_status: AccountStatus
  created_at: string
  license_number: string | null
  license_verified_at: string | null
}

export type ProfileListResult = {
  rows: ProfileListRow[]
  count: number
}

/** The preview row that stands in for the signed-in admin. Actions stay hidden. */
export const previewCurrentUserId = "preview-signed-in-admin"

type PreviewProfile = ProfileListRow & { activeShipments: number }
type PreviewSeed = Omit<PreviewProfile, "id" | "created_at" | "license_number" | "license_verified_at">

const namedPreviewProfiles: PreviewSeed[] = [
  {
    full_name: "Preview Admin — signed-in user",
    phone: "+966 50 000 0001",
    role: "admin",
    account_status: "active",
    activeShipments: 0,
  },
  {
    full_name: "Preview Customer — Sara Alharbi",
    phone: "+966 55 100 0002",
    role: "customer",
    account_status: "active",
    activeShipments: 1,
  },
  {
    full_name: "Preview Carrier — Omar Alqahtani",
    phone: "+966 54 200 0003",
    role: "carrier",
    account_status: "active",
    activeShipments: 2,
  },
  {
    full_name: "Preview Customer — Nora Alsaleh",
    phone: "+966 55 100 0004",
    role: "customer",
    account_status: "suspended",
    activeShipments: 0,
  },
  {
    full_name: "Preview Carrier — Fahad Alotaibi",
    phone: "+966 54 200 0005",
    role: "carrier",
    account_status: "suspended",
    activeShipments: 3,
  },
  {
    full_name: "Preview Admin — second admin",
    phone: "+966 50 000 0006",
    role: "admin",
    account_status: "active",
    activeShipments: 0,
  },
]

function buildPreviewProfiles(): PreviewProfile[] {
  const extras: PreviewSeed[] = Array.from(
    { length: 19 },
    (_, index) => {
      const n = index + 1
      const role: UserRole = n % 5 === 0 ? "admin" : n % 2 === 0 ? "carrier" : "customer"
      const account_status: AccountStatus = n % 4 === 0 ? "suspended" : "active"
      const roleLabel = role === "carrier" ? "Carrier" : role === "admin" ? "Admin" : "Customer"
      return {
        full_name: `Preview ${roleLabel} ${n}`,
        phone: `+966 53 300 ${String(1000 + n)}`,
        role,
        account_status,
        activeShipments: role === "admin" ? 0 : n % 3,
      }
    },
  )

  return [...namedPreviewProfiles, ...extras].map((row, index) => ({
    ...row,
    id: index === 0 ? previewCurrentUserId : `preview-user-${index + 1}`,
    created_at: new Date(Date.UTC(2026, 9, 28 - index, 6, 30, 0)).toISOString(),
    license_number: null,
    license_verified_at: null,
  }))
}

function assertPreviewAllowed() {
  // PREVIEW: production builds and configured projects must not receive these rows.
  if (process.env.NODE_ENV === "production" || !isPreviewAllowed()) {
    throw new Error("Preview profiles are not available.")
  }
}

export function parseProfileListFilters(input: {
  role?: string
  status?: string
  q?: string
  licence?: string
  page?: string
}): ProfileListFilters {
  const role = userRoles.find((value) => value === input.role)
  const accountStatus = accountStatuses.find((value) => value === input.status)
  const search = input.q?.trim() || undefined
  const pendingLicence = input.licence === "pending" ? true : undefined
  const parsedPage = Number(input.page)
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1

  return { role, accountStatus, search, pendingLicence, page }
}

export function matchesSearch(row: ProfileListRow, search: string) {
  const needle = search.toLowerCase()
  return (
    (row.full_name ?? "").toLowerCase().includes(needle) ||
    (row.phone ?? "").toLowerCase().includes(needle)
  )
}

export function pageSlice<T>(rows: T[], page: number) {
  const from = (page - 1) * usersPageSize
  return rows.slice(from, from + usersPageSize)
}

/**
 * PREVIEW: in-memory stand-in for public.profiles.
 * Every name starts with "Preview". Never call this when Supabase is configured
 * or when NODE_ENV is production.
 */
export function listPreviewProfiles(filters: ProfileListFilters): ProfileListResult & {
  activeShipments: Record<string, number>
} {
  assertPreviewAllowed()

  const filtered = buildPreviewProfiles().filter((row) => {
    if (filters.role && row.role !== filters.role) return false
    if (filters.accountStatus && row.account_status !== filters.accountStatus) return false
    if (filters.search && !matchesSearch(row, filters.search)) return false
    if (filters.pendingLicence && !isPendingLicence(row)) return false
    return true
  })

  const rows = pageSlice(filtered, filters.page)
  const activeShipments: Record<string, number> = {}
  for (const row of rows) activeShipments[row.id] = row.activeShipments

  return {
    rows: rows.map((row) => ({
      id: row.id,
      full_name: row.full_name,
      phone: row.phone,
      role: row.role,
      account_status: row.account_status,
      created_at: row.created_at,
      license_number: row.license_number,
      license_verified_at: row.license_verified_at,
    })),
    count: filtered.length,
    activeShipments,
  }
}

export function ilikeTerm(search: string) {
  const cleaned = search.replace(/[%_,().*\\"]/g, "").trim()
  if (!cleaned) return null
  return `"%${cleaned}%"`
}

function isUserRole(value: unknown): value is UserRole {
  return userRoles.some((role) => role === value)
}

function isAccountStatus(value: unknown): value is AccountStatus {
  return accountStatuses.some((status) => status === value)
}

export function toProfileRow(value: unknown): ProfileListRow {
  if (!value || typeof value !== "object") throw new Error("Unexpected profile row.")

  const row = value as Record<string, unknown>
  if (typeof row.id !== "string" || typeof row.created_at !== "string") {
    throw new Error("Unexpected profile row.")
  }
  if (!isUserRole(row.role) || !isAccountStatus(row.account_status)) {
    throw new Error("Unexpected profile row.")
  }

  return {
    id: row.id,
    full_name: typeof row.full_name === "string" ? row.full_name : null,
    phone: typeof row.phone === "string" ? row.phone : null,
    role: row.role,
    account_status: row.account_status,
    created_at: row.created_at,
    license_number: typeof row.license_number === "string" && row.license_number.trim() ? row.license_number : null,
    license_verified_at: typeof row.license_verified_at === "string" ? row.license_verified_at : null,
  }
}

export function isPendingLicence(row: ProfileListRow) {
  return row.role === "carrier" && Boolean(row.license_number?.trim()) && row.license_verified_at == null
}

export async function listProfiles(filters: ProfileListFilters): Promise<ProfileListResult> {
  const supabase = await createClient()
  const from = (filters.page - 1) * usersPageSize
  const to = from + usersPageSize - 1

  let query = supabase
    .from("profiles")
    .select(
      "id, full_name, phone, role, account_status, created_at, license_number, license_verified_at",
      { count: "exact" },
    )

  if (filters.role) query = query.eq("role", filters.role)
  if (filters.accountStatus) query = query.eq("account_status", filters.accountStatus)
  if (filters.pendingLicence) {
    query = query
      .eq("role", "carrier")
      .is("license_verified_at", null)
      .not("license_number", "is", null)
      .neq("license_number", "")
      .filter("license_number", "match", "\\S")
  }

  const term = filters.search ? ilikeTerm(filters.search) : null
  if (term) query = query.or(`full_name.ilike.${term},phone.ilike.${term}`)

  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .range(from, to)

  if (error) throw new Error(error.message)

  const rows = (data ?? []).map(toProfileRow)
  return { rows, count: count ?? rows.length }
}

export type ProfileDetail = ProfileListRow & {
  license_number: string | null
  license_verified_at: string | null
  license_verified_by_name: string | null
  activeShipments: number
}

export type PagedRows<T> = { rows: T[]; count: number }

export type CustomerRequestRow = {
  id: string
  ref_no: number | null
  pickup_city: string | null
  destination_city: string | null
  status: string
  preferred_pickup_date: string
  created_at: string
}

export type CarrierVehicleRow = {
  id: string
  plate_number: string
  vehicle_type: string
  max_payload_kg: number
  cargo_length_cm: number
  cargo_width_cm: number
  cargo_height_cm: number
  created_at: string
}

export type CarrierTripRow = {
  id: string
  origin_city: string
  destination_city: string
  departure_date: string
  arrival_date: string
  status: string
  plate_number: string | null
}

export type CarrierOfferRow = {
  id: string
  ref_no: number | null
  status: string
  price_sar: number
  proposed_pickup_at: string
  origin_city: string | null
  destination_city: string | null
}

export function pageNumber(value: string | undefined) {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1
}

/** PREVIEW: profile from the existing preview list only. License fields stay empty. */
export function getPreviewProfileDetail(id: string): ProfileDetail | null {
  assertPreviewAllowed()
  const row = buildPreviewProfiles().find((item) => item.id === id)
  if (!row) return null
  return {
    id: row.id,
    full_name: row.full_name,
    phone: row.phone,
    role: row.role,
    account_status: row.account_status,
    created_at: row.created_at,
    license_number: null,
    license_verified_at: null,
    license_verified_by_name: null,
    activeShipments: row.activeShipments,
  }
}

export async function getProfileDetail(id: string): Promise<ProfileDetail | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, full_name, phone, role, account_status, created_at, license_number, license_verified_at, license_verified_by",
    )
    .eq("id", id)
    .maybeSingle()

  if (error) throw new Error(error.message)
  if (!data) return null

  const row = data as Record<string, unknown>
  const base = toProfileRow(row)
  const verifierId = typeof row.license_verified_by === "string" ? row.license_verified_by : null
  let verifierName: string | null = null
  if (verifierId) {
    const { data: verifier, error: verifierError } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", verifierId)
      .maybeSingle()
    if (verifierError) throw new Error(verifierError.message)
    const name = verifier && typeof verifier === "object" ? (verifier as { full_name?: unknown }).full_name : null
    verifierName = typeof name === "string" && name.trim() ? name.trim() : null
  }

  const { data: count, error: countError } = await supabase.rpc("active_shipment_count", { p_user: id })
  if (countError) throw new Error(countError.message)
  if (typeof count !== "number" || !Number.isInteger(count)) {
    throw new Error("Unexpected active shipment count.")
  }

  return {
    ...base,
    license_number: typeof row.license_number === "string" && row.license_number.trim() ? row.license_number : null,
    license_verified_at: typeof row.license_verified_at === "string" ? row.license_verified_at : null,
    license_verified_by_name: verifierName,
    activeShipments: count,
  }
}

export async function listCustomerRequests(customerId: string, page: number): Promise<PagedRows<CustomerRequestRow>> {
  const supabase = await createClient()
  const { data, error, count } = await supabase
    .from("shipment_requests")
    .select("id, ref_no, pickup_city, destination_city, status, preferred_pickup_date, created_at", { count: "exact" })
    .eq("customer_id", customerId)
    .order("created_at", { ascending: false })
    .range((page - 1) * usersPageSize, page * usersPageSize - 1)

  if (error) throw new Error(error.message)
  const rows = (data ?? []).map((value) => {
    const row = objectRow(value)
    if (typeof row.id !== "string" || typeof row.status !== "string" || typeof row.created_at !== "string") {
      throw new Error("Unexpected shipment request.")
    }
    if (typeof row.preferred_pickup_date !== "string") throw new Error("Unexpected shipment request.")
    return {
      id: row.id,
      ref_no: numberValue(row.ref_no),
      pickup_city: textOrNull(row.pickup_city),
      destination_city: textOrNull(row.destination_city),
      status: row.status,
      preferred_pickup_date: row.preferred_pickup_date,
      created_at: row.created_at,
    }
  })
  return { rows, count: count ?? rows.length }
}

export async function listCarrierVehicles(carrierId: string, page: number): Promise<PagedRows<CarrierVehicleRow>> {
  const supabase = await createClient()
  const { data, error, count } = await supabase
    .from("vehicles")
    .select(
      "id, plate_number, vehicle_type, max_payload_kg, cargo_length_cm, cargo_width_cm, cargo_height_cm, created_at",
      { count: "exact" },
    )
    .eq("carrier_id", carrierId)
    .order("created_at", { ascending: false })
    .range((page - 1) * usersPageSize, page * usersPageSize - 1)

  if (error) throw new Error(error.message)
  const rows = (data ?? []).map((value) => {
    const row = objectRow(value)
    const payload = numberValue(row.max_payload_kg)
    const length = numberValue(row.cargo_length_cm)
    const width = numberValue(row.cargo_width_cm)
    const height = numberValue(row.cargo_height_cm)
    if (
      typeof row.id !== "string" ||
      typeof row.plate_number !== "string" ||
      typeof row.vehicle_type !== "string" ||
      typeof row.created_at !== "string" ||
      payload === null ||
      length === null ||
      width === null ||
      height === null
    ) {
      throw new Error("Unexpected vehicle.")
    }
    return {
      id: row.id,
      plate_number: row.plate_number,
      vehicle_type: row.vehicle_type,
      max_payload_kg: payload,
      cargo_length_cm: length,
      cargo_width_cm: width,
      cargo_height_cm: height,
      created_at: row.created_at,
    }
  })
  return { rows, count: count ?? rows.length }
}

export async function listCarrierTrips(carrierId: string, page: number): Promise<PagedRows<CarrierTripRow>> {
  const supabase = await createClient()
  const { data, error, count } = await supabase
    .from("trips")
    .select("id, origin_city, destination_city, departure_date, arrival_date, status, vehicle_id", { count: "exact" })
    .eq("carrier_id", carrierId)
    .order("departure_date", { ascending: false })
    .range((page - 1) * usersPageSize, page * usersPageSize - 1)

  if (error) throw new Error(error.message)
  const parsed = (data ?? []).map((value) => {
    const row = objectRow(value)
    if (
      typeof row.id !== "string" ||
      typeof row.origin_city !== "string" ||
      typeof row.destination_city !== "string" ||
      typeof row.departure_date !== "string" ||
      typeof row.arrival_date !== "string" ||
      typeof row.status !== "string" ||
      typeof row.vehicle_id !== "string"
    ) {
      throw new Error("Unexpected trip.")
    }
    return row as {
      id: string
      origin_city: string
      destination_city: string
      departure_date: string
      arrival_date: string
      status: string
      vehicle_id: string
    }
  })

  const plates = await platesByVehicle(supabase, parsed.map((row) => row.vehicle_id))
  return {
    rows: parsed.map((row) => ({
      id: row.id,
      origin_city: row.origin_city,
      destination_city: row.destination_city,
      departure_date: row.departure_date,
      arrival_date: row.arrival_date,
      status: row.status,
      plate_number: plates.get(row.vehicle_id) ?? null,
    })),
    count: count ?? parsed.length,
  }
}

export async function listCarrierOffers(carrierId: string, page: number): Promise<PagedRows<CarrierOfferRow>> {
  const supabase = await createClient()
  const { data, error, count } = await supabase
    .from("offers")
    .select("id, status, price_sar, proposed_pickup_at, trip_id, request:shipment_requests!offers_request_id_fkey(ref_no)", {
      count: "exact",
    })
    .eq("carrier_id", carrierId)
    .order("created_at", { ascending: false })
    .range((page - 1) * usersPageSize, page * usersPageSize - 1)

  if (error) throw new Error(error.message)
  const parsed = (data ?? []).map((value) => {
    const row = objectRow(value)
    const price = numberValue(row.price_sar)
    if (
      typeof row.id !== "string" ||
      typeof row.status !== "string" ||
      price === null ||
      typeof row.proposed_pickup_at !== "string" ||
      typeof row.trip_id !== "string"
    ) {
      throw new Error("Unexpected offer.")
    }
    return {
      id: row.id,
      status: row.status,
      price_sar: price,
      proposed_pickup_at: row.proposed_pickup_at,
      trip_id: row.trip_id,
      ref_no: embeddedRef(row.request),
    }
  })

  const routes = await routesByTrip(supabase, parsed.map((row) => row.trip_id))
  return {
    rows: parsed.map((row) => {
      const route = routes.get(row.trip_id)
      return {
        id: row.id,
        ref_no: row.ref_no,
        status: row.status,
        price_sar: row.price_sar,
        proposed_pickup_at: row.proposed_pickup_at,
        origin_city: route?.origin ?? null,
        destination_city: route?.destination ?? null,
      }
    }),
    count: count ?? parsed.length,
  }
}

function objectRow(value: unknown) {
  if (!value || typeof value !== "object") throw new Error("Unexpected row.")
  return value as Record<string, unknown>
}

function textOrNull(value: unknown) {
  return typeof value === "string" && value.trim() ? value : null
}

export function numberValue(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value)
  return null
}

function embeddedRef(value: unknown) {
  const row = Array.isArray(value) ? value[0] : value
  if (!row || typeof row !== "object") return null
  return numberValue((row as { ref_no?: unknown }).ref_no)
}

async function platesByVehicle(supabase: Awaited<ReturnType<typeof createClient>>, ids: string[]) {
  const plates = new Map<string, string>()
  const unique = [...new Set(ids)]
  if (unique.length === 0) return plates
  const { data, error } = await supabase.from("vehicles").select("id, plate_number").in("id", unique)
  if (error) throw new Error(error.message)
  for (const value of data ?? []) {
    const row = objectRow(value)
    if (typeof row.id === "string" && typeof row.plate_number === "string") plates.set(row.id, row.plate_number)
  }
  return plates
}

async function routesByTrip(supabase: Awaited<ReturnType<typeof createClient>>, ids: string[]) {
  const routes = new Map<string, { origin: string | null; destination: string | null }>()
  const unique = [...new Set(ids)]
  if (unique.length === 0) return routes
  const { data, error } = await supabase.from("trips").select("id, origin_city, destination_city").in("id", unique)
  if (error) throw new Error(error.message)
  for (const value of data ?? []) {
    const row = objectRow(value)
    if (typeof row.id !== "string") continue
    routes.set(row.id, { origin: textOrNull(row.origin_city), destination: textOrNull(row.destination_city) })
  }
  return routes
}
