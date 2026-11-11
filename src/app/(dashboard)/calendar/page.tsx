import { ChevronLeft, ChevronRight, Flag, Package, Truck } from "lucide-react"
import Link from "next/link"
import { connection } from "next/server"
import { Suspense } from "react"

import { EventChip, EventRow, MoreEvents } from "@/components/calendar/event-details"
import { eventTone } from "@/components/calendar/event-tone"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { en } from "@/lib/i18n/en"
import { isPreviewAllowed } from "@/lib/preview"
import {
  getCalendarEvents,
  monthRange,
  riyadhDateKey,
  type CalendarEvent,
  type CalendarEventKind,
} from "@/lib/queries/calendar"
import { cn } from "@/lib/utils"

type CalendarView = "all" | CalendarEventKind

const filters: Array<{ view: CalendarView; label: string }> = [
  { view: "all", label: en.pages.calendar.filterAll },
  { view: "shipment", label: en.pages.calendar.shipmentPickups },
  { view: "departure", label: en.pages.calendar.tripDepartures },
  { view: "arrival", label: en.pages.calendar.tripArrivals },
]

const monthTitle = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Riyadh",
  month: "long",
  year: "numeric",
})

export default function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; view?: string }>
}) {
  const copy = en.pages.calendar

  return (
    <>
      <PageHeader title={copy.title} description={copy.description} />
      {isPreviewAllowed() ? (
        <p className="mb-4 rounded-lg border bg-muted px-3 py-2 text-sm text-muted-foreground">{copy.previewNotice}</p>
      ) : null}
      <Suspense fallback={<CalendarFallback />}>
        <CalendarMonth searchParams={searchParams} />
      </Suspense>
    </>
  )
}

async function CalendarMonth({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; view?: string }>
}) {
  await connection()
  const params = await searchParams
  const today = riyadhToday()
  const selected = parseMonth(params.month) ?? { year: today.year, month: today.month }
  const view = parseView(params.view)
  const events = isPreviewAllowed() ? [] : await getCalendarEvents(selected.year, selected.month)
  const visible = view === "all" ? events : events.filter((event) => event.kind === view)
  const copy = en.pages.calendar
  const cells = monthCells(selected.year, selected.month)
  const byDate = new Map<string, CalendarEvent[]>()
  for (const event of visible) {
    const list = byDate.get(event.date) ?? []
    list.push(event)
    byDate.set(event.date, list)
  }
  const previous = shiftMonth(selected.year, selected.month, -1)
  const next = shiftMonth(selected.year, selected.month, 1)
  const title = monthTitle.format(new Date(Date.UTC(selected.year, selected.month - 1, 1, 12)))

  return (
    <>
      <section className="overflow-hidden rounded-xl bg-card text-card-foreground shadow-sm ring-1 ring-foreground/10">
        <div className="flex flex-wrap items-center gap-2 border-b px-3 py-3 md:px-4">
          <h2 className="min-w-0 flex-1 text-base font-medium">{title}</h2>
          <Link
            href={calendarHref(previous, view)}
            aria-label={copy.previousMonth}
            className={cn(buttonVariants({ variant: "outline", size: "icon-sm" }))}
          >
            <ChevronLeft />
          </Link>
          <Link href={calendarHref(null, view)} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
            {copy.today}
          </Link>
          <Link
            href={calendarHref(next, view)}
            aria-label={copy.nextMonth}
            className={cn(buttonVariants({ variant: "outline", size: "icon-sm" }))}
          >
            <ChevronRight />
          </Link>
        </div>
        <nav aria-label={copy.filterLabel} className="flex flex-wrap gap-1 border-b px-3 py-2 md:px-4">
          {filters.map((filter) => {
            const selectedFilter = filter.view === view
            return (
              <Link
                key={filter.view}
                href={calendarHref(params.month ? selected : null, filter.view)}
                aria-current={selectedFilter ? "page" : undefined}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs focus-visible:ring-2 focus-visible:ring-[#102D35] focus-visible:outline-none",
                  selectedFilter && filter.view !== "all" && eventTone(filter.view),
                  selectedFilter && filter.view === "all" && "bg-[#102D35] text-[#E8F7F5]",
                  !selectedFilter && "text-foreground ring-1 ring-foreground/10",
                )}
              >
                <FilterMark view={filter.view} selected={selectedFilter} />
                {filter.label}
              </Link>
            )
          })}
        </nav>
        <div className="grid grid-cols-7 border-b text-center text-[10px] font-medium text-muted-foreground sm:text-xs">
          {copy.weekdays.map((day) => (
            <div key={day} className="px-0.5 py-1.5">
              {day}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((date, index) => {
            const dayEvents = date ? (byDate.get(date) ?? []) : []
            const todayCell = date === today.key
            return (
              <div
                key={date ?? `empty-${index}`}
                className="min-h-16 border-r border-b p-0.5 last:border-r-0 sm:min-h-[4.5rem] sm:p-1"
              >
                {date ? (
                  <>
                    <span
                      className={cn(
                        "inline-flex size-5 items-center justify-center rounded-full text-[11px]",
                        todayCell ? "bg-[#102D35] font-medium text-[#E8F7F5]" : "text-foreground",
                      )}
                    >
                      {Number(date.slice(8))}
                    </span>
                    <ul className="mt-0.5 flex flex-col gap-0.5">
                      {dayEvents.slice(0, 2).map((event) => (
                        <li key={`${event.kind}-${event.id}`}>
                          <EventChip event={event} />
                        </li>
                      ))}
                      {dayEvents.length > 2 ? (
                        <li>
                          <MoreEvents date={date} events={dayEvents} hidden={dayEvents.length - 2} />
                        </li>
                      ) : null}
                    </ul>
                  </>
                ) : null}
              </div>
            )
          })}
        </div>
      </section>
      {visible.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title={copy.emptyTitle}
            description={events.length === 0 ? copy.emptyDescription : copy.emptyFiltered}
          />
        </div>
      ) : (
        <ul className="mt-4 flex flex-col gap-2">
          {visible.map((event) => (
            <li key={`${event.kind}-${event.id}`}>
              <EventRow event={event} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function CalendarFallback() {
  return (
    <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10" aria-busy="true">
      <p className="sr-only">{en.shell.loading}</p>
      <div className="flex items-center gap-2 border-b px-4 py-3">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="ml-auto size-7" />
        <Skeleton className="h-7 w-16" />
        <Skeleton className="size-7" />
      </div>
      <div className="flex gap-1 border-b px-4 py-2">
        <Skeleton className="h-6 w-12" />
        <Skeleton className="h-6 w-28" />
        <Skeleton className="h-6 w-28" />
        <Skeleton className="h-6 w-24" />
      </div>
      <Skeleton className="h-72 w-full rounded-none" />
    </div>
  )
}

function FilterMark({ view, selected }: { view: CalendarView; selected: boolean }) {
  if (view === "all") return null
  const Icon = view === "shipment" ? Package : view === "departure" ? Truck : Flag
  return (
    <>
      {selected ? null : <span className={cn("size-2 shrink-0 rounded-sm", eventTone(view))} aria-hidden />}
      <Icon aria-hidden className={cn("size-3", view === "arrival" && !selected && "text-[#102D35]")} />
    </>
  )
}

function riyadhToday() {
  const key = riyadhDateKey(new Date().toISOString()) ?? "1970-01-01"
  const [year, month] = key.split("-").map(Number)
  return { key, year, month }
}

function parseMonth(value: string | undefined) {
  if (!value || !/^\d{4}-\d{2}$/.test(value)) return null
  const [year, month] = value.split("-").map(Number)
  if (year < 2000 || year > 2100 || month < 1 || month > 12) return null
  return { year, month }
}

function shiftMonth(year: number, month: number, delta: number) {
  const index = year * 12 + (month - 1) + delta
  return { year: Math.floor(index / 12), month: ((index % 12) + 12) % 12 + 1 }
}

function parseView(value: string | undefined): CalendarView {
  if (value === "shipment" || value === "departure" || value === "arrival") return value
  return "all"
}

function calendarHref(month: { year: number; month: number } | null, view: CalendarView) {
  const params = new URLSearchParams()
  if (month) params.set("month", `${month.year}-${String(month.month).padStart(2, "0")}`)
  if (view !== "all") params.set("view", view)
  const query = params.toString()
  return query ? `/calendar?${query}` : "/calendar"
}

function monthCells(year: number, month: number) {
  const { start } = monthRange(year, month)
  const [startYear, startMonth, startDay] = start.split("-").map(Number)
  const firstWeekday = new Date(Date.UTC(startYear, startMonth - 1, startDay)).getUTCDay()
  const leading = (firstWeekday + 6) % 7
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const cells: Array<string | null> = []
  for (let index = 0; index < leading; index += 1) cells.push(null)
  for (let day = 1; day <= days; day += 1) {
    cells.push(`${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`)
  }
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}
