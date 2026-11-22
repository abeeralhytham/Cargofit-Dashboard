export const carrierTabs = ["overview", "vehicles", "trips", "license"] as const
export type CarrierTab = (typeof carrierTabs)[number]
export type PageKey = "requests" | "vehicles" | "trips" | "offers"
export type Pages = Record<PageKey, number>

export function parseTab(value: string | undefined): CarrierTab {
  return carrierTabs.find((tab) => tab === value) ?? "overview"
}

export function detailsHref(id: string, key: PageKey, page: number, current: Pages, tab?: CarrierTab) {
  const next = { ...current, [key]: page }
  const search = new URLSearchParams()
  if (tab && tab !== "overview") search.set("tab", tab)
  for (const [name, value] of Object.entries(next)) {
    if (value > 1) search.set(name, String(value))
  }
  const qs = search.toString()
  return qs ? `/users/${id}?${qs}` : `/users/${id}`
}

export function tabHref(id: string, tab: CarrierTab, pages: Pages) {
  const search = new URLSearchParams()
  if (tab !== "overview") search.set("tab", tab)
  for (const [name, value] of Object.entries(pages)) {
    if (value > 1) search.set(name, String(value))
  }
  const qs = search.toString()
  return qs ? `/users/${id}?${qs}` : `/users/${id}`
}
