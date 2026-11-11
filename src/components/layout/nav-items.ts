import {
  Calendar,
  HandCoins,
  LayoutDashboard,
  Package,
  Route,
  Settings,
  Truck,
  Users,
  type LucideIcon,
} from "lucide-react"

import { en } from "@/lib/i18n/en"

export type NavItem = {
  title: string
  href: string
  icon: LucideIcon
}

export const navItems: NavItem[] = [
  { title: en.nav.overview, href: "/", icon: LayoutDashboard },
  { title: en.nav.users, href: "/users", icon: Users },
  { title: en.nav.shipments, href: "/shipments", icon: Package },
  { title: en.nav.trips, href: "/trips", icon: Route },
  { title: en.nav.vehicles, href: "/vehicles", icon: Truck },
  { title: en.nav.offers, href: "/offers", icon: HandCoins },
  { title: en.nav.calendar, href: "/calendar", icon: Calendar },
  { title: en.nav.settings, href: "/settings", icon: Settings },
]

export function isActivePath(pathname: string, href: string) {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function titleForPath(pathname: string) {
  if (pathname.startsWith("/users/")) return en.pages.userDetails.title
  if (pathname.startsWith("/shipments/")) return en.pages.shipmentDetails.title
  if (pathname.startsWith("/trips/")) return en.pages.tripDetails.title

  const match = navItems.find((item) => isActivePath(pathname, item.href))
  return match?.title ?? en.brand
}
