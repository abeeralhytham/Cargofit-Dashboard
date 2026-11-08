/**
 * Labels and badge colors for every enum in the database schema.
 * The database schema lives in the cargofit-database repository
 * (supabase/migrations/).
 * Badge names match the variants on the shadcn Badge component.
 */

type BadgeVariant = "default" | "secondary" | "destructive" | "outline"

type EnumMeta = Record<string, { label: string; badge: BadgeVariant }>

export const userRole = {
  customer: { label: "Customer", badge: "secondary" },
  carrier: { label: "Carrier", badge: "outline" },
  admin: { label: "Admin", badge: "default" },
} as const satisfies EnumMeta

export const accountStatus = {
  active: { label: "Active", badge: "default" },
  suspended: { label: "Suspended", badge: "destructive" },
} as const satisfies EnumMeta

export const tripStatus = {
  active: { label: "Active", badge: "default" },
  completed: { label: "Completed", badge: "secondary" },
  cancelled: { label: "Cancelled", badge: "destructive" },
} as const satisfies EnumMeta

export const requestStatus = {
  open: { label: "Open", badge: "secondary" },
  offered: { label: "Offered", badge: "outline" },
  confirmed: { label: "Confirmed", badge: "default" },
  picked_up: { label: "Picked up", badge: "default" },
  in_transit: { label: "In transit", badge: "default" },
  delivered: { label: "Delivered", badge: "secondary" },
  cancelled: { label: "Cancelled", badge: "destructive" },
} as const satisfies EnumMeta

export const offerStatus = {
  pending: { label: "Pending", badge: "outline" },
  accepted: { label: "Accepted", badge: "default" },
  rejected: { label: "Rejected", badge: "destructive" },
  withdrawn: { label: "Withdrawn", badge: "secondary" },
} as const satisfies EnumMeta

export const dimensionSource = {
  manual: { label: "Manual", badge: "secondary" },
  estimated: { label: "Estimated", badge: "outline" },
} as const satisfies EnumMeta

export const enumMeta = {
  user_role: userRole,
  account_status: accountStatus,
  trip_status: tripStatus,
  request_status: requestStatus,
  offer_status: offerStatus,
  dimension_source: dimensionSource,
} as const

export type EnumName = keyof typeof enumMeta
