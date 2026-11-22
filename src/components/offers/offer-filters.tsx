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
import { offerStatus } from "@/lib/constants"
import { en } from "@/lib/i18n/en"

const offerStatuses = ["pending", "accepted", "rejected", "withdrawn"] as const
const all = "all"

function isOfferStatus(value: string | null): value is (typeof offerStatuses)[number] {
  return offerStatuses.some((status) => status === value)
}

export function OfferFilters() {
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
  const statusValue = isOfferStatus(statusParam) ? statusParam : all

  function statusLabel(value: string | null) {
    if (!isOfferStatus(value)) return en.pages.offers.allStatuses
    return offerStatus[value].label
  }

  return (
    <div className="flex flex-col gap-1.5 sm:max-w-xs">
      <Label>{en.pages.offers.statusFilter}</Label>
      <Select value={statusValue} onValueChange={(value) => setParam("status", value)}>
        <SelectTrigger className="w-full">
          <SelectValue>{statusLabel}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={all}>{en.pages.offers.allStatuses}</SelectItem>
          {offerStatuses.map((status) => (
            <SelectItem key={status} value={status}>
              {offerStatus[status].label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
