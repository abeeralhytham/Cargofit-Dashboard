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
import { accountStatus, userRole } from "@/lib/constants"
import { en } from "@/lib/i18n/en"

const userRoles = ["customer", "carrier", "admin"] as const
const accountStatuses = ["active", "suspended"] as const

const all = "all"

function isUserRole(value: string | null): value is (typeof userRoles)[number] {
  return userRoles.some((role) => role === value)
}

function isAccountStatus(value: string | null): value is (typeof accountStatuses)[number] {
  return accountStatuses.some((status) => status === value)
}

export function UserFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const query = searchParams.get("q") ?? ""
  const [search, setSearch] = useState(query)
  const [syncedQuery, setSyncedQuery] = useState(query)

  if (query !== syncedQuery) {
    setSyncedQuery(query)
    setSearch(query)
  }

  useEffect(() => {
    const handle = window.setTimeout(() => {
      const trimmed = search.trim()
      if (trimmed === query) return

      const next = new URLSearchParams(searchParams.toString())
      if (trimmed) next.set("q", trimmed)
      else next.delete("q")
      next.delete("page")
      const qs = next.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname)
    }, 300)

    return () => window.clearTimeout(handle)
  }, [search, query, pathname, router, searchParams])

  function setParam(key: string, value: string | null) {
    const next = new URLSearchParams(searchParams.toString())
    if (!value || value === all) next.delete(key)
    else next.set(key, value)
    next.delete("page")
    const qs = next.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname)
  }

  const roleParam = searchParams.get("role")
  const statusParam = searchParams.get("status")
  const licenceParam = searchParams.get("licence")
  const roleValue = isUserRole(roleParam) ? roleParam : all
  const statusValue = isAccountStatus(statusParam) ? statusParam : all
  const licenceValue = licenceParam === "pending" ? "pending" : all

  function roleLabel(value: string | null) {
    if (!isUserRole(value)) return en.pages.users.allRoles
    return userRole[value].label
  }

  function statusLabel(value: string | null) {
    if (!isAccountStatus(value)) return en.pages.users.allStatuses
    return accountStatus[value].label
  }

  function licenceLabel(value: string | null) {
    if (value === "pending") return en.pages.users.pendingLicence
    return en.pages.users.allLicences
  }

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 lg:max-w-sm">
        <Label htmlFor="user-search">{en.pages.users.searchLabel}</Label>
        <Input
          id="user-search"
          value={search}
          placeholder={en.pages.users.searchPlaceholder}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex">
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label>{en.pages.users.roleFilter}</Label>
          <Select value={roleValue} onValueChange={(value) => setParam("role", value)}>
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue>{roleLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={all}>{en.pages.users.allRoles}</SelectItem>
              {userRoles.map((role) => (
                <SelectItem key={role} value={role}>
                  {userRole[role].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label>{en.pages.users.statusFilter}</Label>
          <Select value={statusValue} onValueChange={(value) => setParam("status", value)}>
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue>{statusLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={all}>{en.pages.users.allStatuses}</SelectItem>
              {accountStatuses.map((status) => (
                <SelectItem key={status} value={status}>
                  {accountStatus[status].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label>{en.pages.users.licenceFilter}</Label>
          <Select value={licenceValue} onValueChange={(value) => setParam("licence", value)}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue>{licenceLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={all}>{en.pages.users.allLicences}</SelectItem>
              <SelectItem value="pending">{en.pages.users.pendingLicence}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  )
}
