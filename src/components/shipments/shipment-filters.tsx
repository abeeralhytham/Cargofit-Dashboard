"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { requestStatus } from "@/lib/constants"
import { en } from "@/lib/i18n/en"

const requestStatuses = [
  "open",
  "offered",
  "confirmed",
  "picked_up",
  "in_transit",
  "delivered",
  "cancelled",
] as const

const all = "all"

function isRequestStatus(value: string | null): value is (typeof requestStatuses)[number] {
  return requestStatuses.some((status) => status === value)
}

function isIsoDate(value: string | null): value is string {
  return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value))
}

export function ShipmentFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const query = searchParams.get("city") ?? ""
  const [city, setCity] = useState(query)
  const [syncedQuery, setSyncedQuery] = useState(query)

  if (query !== syncedQuery) {
    setSyncedQuery(query)
    setCity(query)
  }

  useEffect(() => {
    const handle = window.setTimeout(() => {
      const trimmed = city.trim()
      if (trimmed === query) return

      const next = new URLSearchParams(searchParams.toString())
      if (trimmed) next.set("city", trimmed)
      else next.delete("city")
      next.delete("page")
      const qs = next.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname)
    }, 300)

    return () => window.clearTimeout(handle)
  }, [city, query, pathname, router, searchParams])

  function setParam(key: string, value: string | null) {
    const next = new URLSearchParams(searchParams.toString())
    if (!value || value === all) next.delete(key)
    else next.set(key, value)
    next.delete("page")
    const qs = next.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname)
  }

  const statusParam = searchParams.get("status")
  const statusValue = isRequestStatus(statusParam) ? statusParam : all
  const fromParam = searchParams.get("from")
  const toParam = searchParams.get("to")
  const fromValue = isIsoDate(fromParam) ? fromParam : ""
  const toValue = isIsoDate(toParam) ? toParam : ""

  function statusLabel(value: string | null) {
    if (!isRequestStatus(value)) return en.pages.shipments.allStatuses
    return requestStatus[value].label
  }

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 lg:max-w-sm">
        <Label htmlFor="shipment-city">{en.pages.shipments.cityLabel}</Label>
        <Input
          id="shipment-city"
          value={city}
          placeholder={en.pages.shipments.cityPlaceholder}
          onChange={(event) => setCity(event.target.value)}
        />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:flex">
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label>{en.pages.shipments.statusFilter}</Label>
          <Select value={statusValue} onValueChange={(value) => setParam("status", value)}>
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue>{statusLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={all}>{en.pages.shipments.allStatuses}</SelectItem>
              {requestStatuses.map((status) => (
                <SelectItem key={status} value={status}>
                  {requestStatus[status].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="shipment-from">{en.pages.shipments.createdFrom}</Label>
          <Input
            id="shipment-from"
            type="date"
            value={fromValue}
            onChange={(event) => setParam("from", event.target.value)}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="shipment-to">{en.pages.shipments.createdTo}</Label>
          <Input
            id="shipment-to"
            type="date"
            value={toValue}
            onChange={(event) => setParam("to", event.target.value)}
          />
        </div>
      </div>
    </div>
  )
}
