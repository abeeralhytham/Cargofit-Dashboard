import { cookies } from "next/headers"

/** HttpOnly cookie. It is not a URL parameter and is ignored outside local development. */
export const overviewDemoCookieName = "cargofit_overview_demo"

export function isOverviewDemoAvailable() {
  return process.env.NODE_ENV === "development"
}

export async function isOverviewDemoActive() {
  if (!isOverviewDemoAvailable()) return false
  const cookieStore = await cookies()
  return cookieStore.get(overviewDemoCookieName)?.value === "1"
}
