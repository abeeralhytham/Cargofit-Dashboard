/**
 * Users reads.
 *
 * Teammates: put read-only queries for public.profiles here.
 * Mutations stay at the call site as supabase.rpc
 * ("active_shipment_count" and "set_account_status").
 * Paginate lists with .range() — 20 rows per page.
 *
 * Documented profile columns in this repo: id, full_name, phone, role,
 * account_status, created_at. No license table, license column, or license
 * enum is defined in the dashboard TODOs, src/lib/constants.ts, or the
 * mobile query notes. This file does not select a guessed license field.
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
  page: number
}

export type ProfileListRow = {
  id: string
  full_name: string | null
  phone: string | null
  role: UserRole
  account_status: AccountStatus
  created_at: string
}

export type ProfileListResult = {
  rows: ProfileListRow[]
  count: number
}

/** The preview row that stands in for the signed-in admin. Actions stay hidden. */
export const previewCurrentUserId = "preview-signed-in-admin"

type PreviewProfile = ProfileListRow & { activeShipments: number }

const namedPreviewProfiles: Array<Omit<PreviewProfile, "id" | "created_at">> = [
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
  const extras: Array<Omit<PreviewProfile, "id" | "created_at">> = Array.from(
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
  page?: string
}): ProfileListFilters {
  const role = userRoles.find((value) => value === input.role)
  const accountStatus = accountStatuses.find((value) => value === input.status)
  const search = input.q?.trim() || undefined
  const parsedPage = Number(input.page)
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1

  return { role, accountStatus, search, page }
}

function matchesSearch(row: ProfileListRow, search: string) {
  const needle = search.toLowerCase()
  return (
    (row.full_name ?? "").toLowerCase().includes(needle) ||
    (row.phone ?? "").toLowerCase().includes(needle)
  )
}

function pageSlice<T>(rows: T[], page: number) {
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
    })),
    count: filtered.length,
    activeShipments,
  }
}

function ilikeTerm(search: string) {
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

function toProfileRow(value: unknown): ProfileListRow {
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
  }
}

export async function listProfiles(filters: ProfileListFilters): Promise<ProfileListResult> {
  const supabase = await createClient()
  const from = (filters.page - 1) * usersPageSize
  const to = from + usersPageSize - 1

  let query = supabase
    .from("profiles")
    .select("id, full_name, phone, role, account_status, created_at", { count: "exact" })

  if (filters.role) query = query.eq("role", filters.role)
  if (filters.accountStatus) query = query.eq("account_status", filters.accountStatus)

  const term = filters.search ? ilikeTerm(filters.search) : null
  if (term) query = query.or(`full_name.ilike.${term},phone.ilike.${term}`)

  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .range(from, to)

  if (error) throw new Error(error.message)

  const rows = (data ?? []).map(toProfileRow)
  return { rows, count: count ?? rows.length }
}
