"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { en } from "@/lib/i18n/en"

export function VehicleFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const query = searchParams.get("plate") ?? ""
  const [plate, setPlate] = useState(query)
  const [syncedQuery, setSyncedQuery] = useState(query)

  if (query !== syncedQuery) {
    setSyncedQuery(query)
    setPlate(query)
  }

  useEffect(() => {
    const handle = window.setTimeout(() => {
      const trimmed = plate.trim()
      if (trimmed === query) return

      const next = new URLSearchParams(searchParams.toString())
      if (trimmed) next.set("plate", trimmed)
      else next.delete("plate")
      next.delete("page")
      const qs = next.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname)
    }, 300)

    return () => window.clearTimeout(handle)
  }, [plate, query, pathname, router, searchParams])

  return (
    <div className="flex min-w-0 max-w-sm flex-col gap-1.5">
      <Label htmlFor="vehicle-plate">{en.pages.vehicles.plateLabel}</Label>
      <Input
        id="vehicle-plate"
        value={plate}
        placeholder={en.pages.vehicles.platePlaceholder}
        onChange={(event) => setPlate(event.target.value)}
      />
    </div>
  )
}
