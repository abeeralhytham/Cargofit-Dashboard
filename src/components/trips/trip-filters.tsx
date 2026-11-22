"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"

import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { tripStatus } from "@/lib/constants"
import { en } from "@/lib/i18n/en"

const tripStatuses = ["active", "completed", "cancelled"] as const
const all = "all"

function isTripStatus(value: string | null): value is (typeof tripStatuses)[number] {
  return tripStatuses.some((status) => status === value)
}

export function TripFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  function setParam(key: string, value: string | null) {
    const next = new URLSearchParams(searchParams.toString())
    if (!value || value === all) next.delete(key)
    else next.set(key, value)
    next.delete("page")
    const qs = next.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname)
  }

  const statusParam = searchParams.get("status")
  const statusValue = isTripStatus(statusParam) ? statusParam : all

  function statusLabel(value: string | null) {
    if (!isTripStatus(value)) return en.pages.trips.allStatuses
    return tripStatus[value].label
  }

  return (
    <div className="flex flex-col gap-1.5 sm:max-w-xs">
      <Label>{en.pages.trips.statusFilter}</Label>
      <Select value={statusValue} onValueChange={(value) => setParam("status", value)}>
        <SelectTrigger className="w-full">
          <SelectValue>{statusLabel}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={all}>{en.pages.trips.allStatuses}</SelectItem>
          {tripStatuses.map((status) => (
            <SelectItem key={status} value={status}>
              {tripStatus[status].label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
