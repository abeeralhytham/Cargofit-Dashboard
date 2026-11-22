import type { ProfileListFilters } from "@/lib/queries/users"

export function usersHref(filters: ProfileListFilters, page: number) {
  const search = new URLSearchParams()
  if (filters.role) search.set("role", filters.role)
  if (filters.accountStatus) search.set("status", filters.accountStatus)
  if (filters.pendingLicence) search.set("licence", "pending")
  if (filters.search) search.set("q", filters.search)
  if (page > 1) search.set("page", String(page))
  const qs = search.toString()
  return qs ? `/users?${qs}` : "/users"
}
