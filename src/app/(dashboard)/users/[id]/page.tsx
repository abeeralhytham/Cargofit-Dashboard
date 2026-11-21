import Link from "next/link"
import { connection } from "next/server"
import type { ReactNode } from "react"

import { AccountStatusDialog } from "@/components/users/account-status-dialog"
import { LicenseVerification } from "@/components/users/license-verification"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { StatusBadge } from "@/components/shared/status-badge"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatDate, formatDimensions, formatSAR } from "@/lib/format"
import { en } from "@/lib/i18n/en"
import { isPreviewAllowed, previewEmail } from "@/lib/preview"
import {
  getPreviewProfileDetail,
  previewCurrentUserId,
  getProfileDetail,
  listCarrierOffers,
  listCarrierTrips,
  listCarrierVehicles,
  listCustomerRequests,
  pageNumber,
  usersPageSize,
  type PagedRows,
  type ProfileDetail,
} from "@/lib/queries/users"
import { getAdminUser } from "@/lib/supabase/auth"
import { cn } from "@/lib/utils"

const empty = "—"
const carrierTabs = ["overview", "vehicles", "trips", "license"] as const
type CarrierTab = (typeof carrierTabs)[number]
type PageKey = "requests" | "vehicles" | "trips" | "offers"
type Pages = Record<PageKey, number>

export default async function UserDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ requests?: string; vehicles?: string; trips?: string; offers?: string; tab?: string }>
}) {
  await connection()
  const { id } = await params
  const query = await searchParams
  const pages: Pages = {
    requests: pageNumber(query.requests),
    vehicles: pageNumber(query.vehicles),
    trips: pageNumber(query.trips),
    offers: pageNumber(query.offers),
  }
  const preview = isPreviewAllowed()
  const copy = en.pages.userDetails
  const profile = preview ? getPreviewProfileDetail(id) : await getProfileDetail(id)

  if (!profile) {
    return (
      <>
        <PageHeader title={copy.title} description={copy.description} />
        <EmptyState title={copy.notFoundTitle} description={copy.notFoundDescription} />
      </>
    )
  }

  const session = preview ? null : await getAdminUser()
  const currentUserId = preview ? previewCurrentUserId : session?.user?.id ?? null
  const ownEmail = profile.id === currentUserId ? (preview ? previewEmail : session?.user?.email?.trim() || null) : null
  const canChange = profile.role !== "admin" && profile.id !== currentUserId
  const requests = profile.role === "customer" ? await loadRequests(preview, profile.id, pages.requests) : null
  const vehicles = profile.role === "carrier" ? await loadVehicles(preview, profile.id, pages.vehicles) : null
  const trips = profile.role === "carrier" ? await loadTrips(preview, profile.id, pages.trips) : null
  const offers = profile.role === "carrier" ? await loadOffers(preview, profile.id, pages.offers) : null
  const tab = profile.role === "carrier" ? parseTab(query.tab) : null

  return (
    <div className="flex flex-col gap-3">
      <Link href="/users" className="inline-flex w-fit text-sm text-[#102D35] underline-offset-4 hover:underline">
        {copy.back}
      </Link>
      <ProfileHeader
        profile={profile}
        email={ownEmail}
        canChange={canChange}
        preview={preview}
        showActiveShipments={profile.role !== "admin"}
      />

      {requests ? (
        <RecordSection
          title={copy.requestsTitle}
          emptyTitle={copy.requestsEmpty}
          page={pages.requests}
          result={requests}
          href={(page) => detailsHref(id, "requests", page, pages)}
        >
          <RequestsTable rows={requests.rows} />
        </RecordSection>
      ) : null}

      {tab && vehicles && trips && offers ? (
        <>
          <nav aria-label={copy.sections} className="flex gap-1 overflow-x-auto">
            {carrierTabs.map((item) => (
              <Link
                key={item}
                href={tabHref(id, item, pages)}
                aria-current={item === tab ? "page" : undefined}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap",
                  item === tab ? "bg-[#D8FA57] text-[#102D35]" : "bg-[#102D35]/8 text-[#102D35] hover:bg-[#E8F7F5]",
                )}
              >
                {copy.tabs[item]}
              </Link>
            ))}
          </nav>
          {tab === "overview" ? (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <CountCard label={copy.vehiclesTitle} value={vehicles.count} />
                <CountCard label={copy.tripsTitle} value={trips.count} />
                <CountCard label={copy.offersTitle} value={offers.count} />
              </div>
              <RecordSection
                title={copy.offersTitle}
                emptyTitle={copy.offersEmpty}
                page={pages.offers}
                result={offers}
                href={(page) => detailsHref(id, "offers", page, pages, tab)}
              >
                <OffersTable rows={offers.rows} />
              </RecordSection>
            </>
          ) : null}
          {tab === "vehicles" ? (
            <RecordSection
              title={copy.vehiclesTitle}
              emptyTitle={copy.vehiclesEmpty}
              page={pages.vehicles}
              result={vehicles}
              href={(page) => detailsHref(id, "vehicles", page, pages, tab)}
            >
              <VehiclesTable rows={vehicles.rows} />
            </RecordSection>
          ) : null}
          {tab === "trips" ? (
            <RecordSection
              title={copy.tripsTitle}
              emptyTitle={copy.tripsEmpty}
              page={pages.trips}
              result={trips}
              href={(page) => detailsHref(id, "trips", page, pages, tab)}
            >
              <TripsTable rows={trips.rows} />
            </RecordSection>
          ) : null}
          {tab === "license" ? <LicenseCard profile={profile} preview={preview} /> : null}
        </>
      ) : null}
    </div>
  )
}

function ProfileHeader({
  profile,
  email,
  canChange,
  preview,
  showActiveShipments,
}: {
  profile: ProfileDetail
  email: string | null
  canChange: boolean
  preview: boolean
  showActiveShipments: boolean
}) {
  const copy = en.pages.userDetails
  const name = profile.full_name || empty
  const initial = (profile.full_name || profile.phone || email || empty).trim().charAt(0).toUpperCase() || empty
  const phone = profile.phone?.trim() ? profile.phone.trim() : copy.phoneMissing

  return (
    <section className="rounded-xl bg-[#102D35] px-4 py-3 text-[#E8F7F5] shadow-sm sm:px-5">
      <div className="flex items-center gap-3">
        <span
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#E8F7F5] text-base font-semibold text-[#102D35]"
          aria-hidden
        >
          {initial}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-semibold leading-tight">{name}</h1>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <StatusBadge group="user_role" value={profile.role} />
            <StatusBadge group="account_status" value={profile.account_status} />
          </div>
        </div>
        {canChange ? (
          <AccountStatusDialog
            userId={profile.id}
            fullName={name}
            accountStatus={profile.account_status}
            preview={preview}
            previewActiveShipmentCount={profile.activeShipments}
            triggerClassName="border-[#E8F7F5]/40 bg-transparent text-[#E8F7F5] hover:bg-[#E8F7F5]/10 hover:text-[#E8F7F5]"
          />
        ) : null}
      </div>
      <dl
        className={cn(
          "mt-3 grid grid-cols-1 gap-3 border-t border-[#E8F7F5]/15 pt-3 sm:grid-cols-2",
          showActiveShipments ? "xl:grid-cols-4" : "xl:grid-cols-3",
        )}
      >
        <DarkFact label={copy.email} value={email || copy.emailUnavailable} />
        <DarkFact label={copy.phone} value={phone} />
        <DarkFact label={copy.created} value={formatDate(profile.created_at)} />
        {showActiveShipments ? <DarkFact label={copy.activeShipments} value={String(profile.activeShipments)} /> : null}
      </dl>
    </section>
  )
}

function LicenseCard({ profile, preview }: { profile: ProfileDetail; preview: boolean }) {
  const copy = en.pages.userDetails
  const licenseNumber = profile.license_number?.trim() ?? ""
  const verified = Boolean(profile.license_verified_at)

  return (
    <section className="rounded-xl bg-card px-4 py-3 shadow-sm ring-1 ring-[#102D35]/10 sm:px-5">
      <h2 className="text-sm font-medium text-[#102D35]">{copy.tabs.license}</h2>
      {licenseNumber ? (
        <>
          {verified ? (
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
              <Badge className="bg-[#D8FA57] text-[#102D35]">{copy.verified}</Badge>
              <p className="text-sm text-[#102D35]">
                <span className="text-muted-foreground">{copy.verifiedAt}</span> {formatDate(profile.license_verified_at)}
              </p>
              <p className="text-sm text-[#102D35]">
                <span className="text-muted-foreground">{copy.verifiedBy}</span> {profile.license_verified_by_name || empty}
              </p>
            </div>
          ) : null}
          <dl className="mt-3 grid gap-3 sm:grid-cols-3">
            <LightFact label={copy.licenseNumber} value={licenseNumber} />
          </dl>
          <LicenseVerification
            userId={profile.id}
            licenseNumber={licenseNumber}
            verified={verified}
            preview={preview}
          />
        </>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">{copy.noLicenseNumber}</p>
      )}
    </section>
  )
}

function CountCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-card px-4 py-3 shadow-sm ring-1 ring-[#102D35]/10">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl leading-none font-semibold text-[#102D35] tabular-nums">{value}</p>
    </div>
  )
}

function DarkFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-[#E8F7F5]/70">{label}</dt>
      <dd className="mt-0.5 truncate text-sm font-medium" title={value}>
        {value}
      </dd>
    </div>
  )
}

function LightFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 truncate text-sm font-medium text-[#102D35]">{value}</dd>
    </div>
  )
}

function RecordSection<T>({
  title,
  emptyTitle,
  page,
  result,
  href,
  children,
}: {
  title: string
  emptyTitle: string
  page: number
  result: PagedRows<T>
  href: (page: number) => string
  children: ReactNode
}) {
  const copy = en.pages.userDetails
  const pages = Math.max(1, Math.ceil(result.count / usersPageSize))
  return (
    <section className="overflow-hidden rounded-xl bg-card text-card-foreground shadow-sm ring-1 ring-[#102D35]/10">
      <div className="border-b border-[#102D35]/10 px-4 py-2.5 sm:px-5">
        <h2 className="text-sm font-medium text-[#102D35]">{title}</h2>
      </div>
      {result.rows.length === 0 ? (
        <div className="p-3">
          <EmptyState title={emptyTitle} compact />
        </div>
      ) : (
        children
      )}
      {result.count > usersPageSize ? (
        <div className="flex flex-col gap-2 border-t border-[#102D35]/10 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-sm text-muted-foreground">
            {copy.page} {Math.min(page, pages)} {copy.of} {pages}
          </p>
          <div className="flex gap-2">
            <PagerLink href={page > 1 ? href(page - 1) : null} label={copy.previous} />
            <PagerLink href={page < pages ? href(page + 1) : null} label={copy.next} />
          </div>
        </div>
      ) : null}
    </section>
  )
}

function PagerLink({ href, label }: { href: string | null; label: string }) {
  if (!href) {
    return (
      <span className={cn(buttonVariants({ variant: "outline", size: "sm" }), "pointer-events-none opacity-50")}>
        {label}
      </span>
    )
  }
  return (
    <Link href={href} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
      {label}
    </Link>
  )
}

function RequestsTable({
  rows,
}: {
  rows: Array<{
    id: string
    pickup_city: string | null
    destination_city: string | null
    status: string
    preferred_pickup_date: string
    created_at: string
  }>
}) {
  const columns = en.pages.userDetails.columns
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{columns.route}</TableHead>
          <TableHead>{columns.status}</TableHead>
          <TableHead>{columns.pickup}</TableHead>
          <TableHead>{columns.created}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id}>
            <TableCell className="py-2.5">{route(row.pickup_city, row.destination_city)}</TableCell>
            <TableCell className="py-2.5">
              <StatusBadge group="request_status" value={row.status} />
            </TableCell>
            <TableCell className="py-2.5">{formatDate(row.preferred_pickup_date)}</TableCell>
            <TableCell className="py-2.5">{formatDate(row.created_at)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function VehiclesTable({
  rows,
}: {
  rows: Array<{
    id: string
    plate_number: string
    vehicle_type: string
    max_payload_kg: number
    cargo_length_cm: number
    cargo_width_cm: number
    cargo_height_cm: number
    created_at: string
  }>
}) {
  const columns = en.pages.userDetails.columns
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{columns.plate}</TableHead>
          <TableHead>{columns.type}</TableHead>
          <TableHead>{columns.payload}</TableHead>
          <TableHead>{columns.cargo}</TableHead>
          <TableHead>{columns.created}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id}>
            <TableCell className="py-2.5">{row.plate_number}</TableCell>
            <TableCell className="py-2.5">{row.vehicle_type}</TableCell>
            <TableCell className="py-2.5">{row.max_payload_kg} kg</TableCell>
            <TableCell className="py-2.5">
              {formatDimensions(row.cargo_length_cm, row.cargo_width_cm, row.cargo_height_cm)}
            </TableCell>
            <TableCell className="py-2.5">{formatDate(row.created_at)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function TripsTable({
  rows,
}: {
  rows: Array<{
    id: string
    origin_city: string
    destination_city: string
    departure_date: string
    arrival_date: string
    status: string
    plate_number: string | null
  }>
}) {
  const columns = en.pages.userDetails.columns
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{columns.route}</TableHead>
          <TableHead>{columns.plate}</TableHead>
          <TableHead>{columns.status}</TableHead>
          <TableHead>{columns.departure}</TableHead>
          <TableHead>{columns.arrival}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id}>
            <TableCell className="py-2.5">{route(row.origin_city, row.destination_city)}</TableCell>
            <TableCell className="py-2.5">{row.plate_number || empty}</TableCell>
            <TableCell className="py-2.5">
              <StatusBadge group="trip_status" value={row.status} />
            </TableCell>
            <TableCell className="py-2.5">{formatDate(row.departure_date)}</TableCell>
            <TableCell className="py-2.5">{formatDate(row.arrival_date)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function OffersTable({
  rows,
}: {
  rows: Array<{
    id: string
    status: string
    price_sar: number
    proposed_pickup_at: string
    origin_city: string | null
    destination_city: string | null
  }>
}) {
  const columns = en.pages.userDetails.columns
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{columns.route}</TableHead>
          <TableHead>{columns.status}</TableHead>
          <TableHead>{columns.price}</TableHead>
          <TableHead>{columns.proposedPickup}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id}>
            <TableCell className="py-2.5">{route(row.origin_city, row.destination_city)}</TableCell>
            <TableCell className="py-2.5">
              <StatusBadge group="offer_status" value={row.status} />
            </TableCell>
            <TableCell className="py-2.5">{formatSAR(row.price_sar)}</TableCell>
            <TableCell className="py-2.5">{formatDate(row.proposed_pickup_at)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function route(origin: string | null, destination: string | null) {
  return `${origin || empty} → ${destination || empty}`
}

function parseTab(value: string | undefined): CarrierTab {
  return carrierTabs.find((tab) => tab === value) ?? "overview"
}

function detailsHref(id: string, key: PageKey, page: number, current: Pages, tab?: CarrierTab) {
  const next = { ...current, [key]: page }
  const search = new URLSearchParams()
  if (tab && tab !== "overview") search.set("tab", tab)
  for (const [name, value] of Object.entries(next)) {
    if (value > 1) search.set(name, String(value))
  }
  const qs = search.toString()
  return qs ? `/users/${id}?${qs}` : `/users/${id}`
}

function tabHref(id: string, tab: CarrierTab, pages: Pages) {
  const search = new URLSearchParams()
  if (tab !== "overview") search.set("tab", tab)
  for (const [name, value] of Object.entries(pages)) {
    if (value > 1) search.set(name, String(value))
  }
  const qs = search.toString()
  return qs ? `/users/${id}?${qs}` : `/users/${id}`
}

async function loadRequests(preview: boolean, id: string, page: number) {
  if (preview) return { rows: [], count: 0 }
  return listCustomerRequests(id, page)
}

async function loadVehicles(preview: boolean, id: string, page: number) {
  if (preview) return { rows: [], count: 0 }
  return listCarrierVehicles(id, page)
}

async function loadTrips(preview: boolean, id: string, page: number) {
  if (preview) return { rows: [], count: 0 }
  return listCarrierTrips(id, page)
}

async function loadOffers(preview: boolean, id: string, page: number) {
  if (preview) return { rows: [], count: 0 }
  return listCarrierOffers(id, page)
}
