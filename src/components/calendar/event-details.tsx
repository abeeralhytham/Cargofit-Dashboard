"use client"

import { Flag, Package, Truck, type LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

import { StatusBadge } from "@/components/shared/status-badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { eventTone } from "@/components/calendar/event-tone"
import { formatDate, formatShipmentRef } from "@/lib/format"
import { en } from "@/lib/i18n/en"
import type { CalendarEvent, CalendarEventKind } from "@/lib/queries/calendar"
import { cn } from "@/lib/utils"

const icons: Record<CalendarEventKind, LucideIcon> = {
  shipment: Package,
  departure: Truck,
  arrival: Flag,
}

export function eventLabel(kind: CalendarEventKind) {
  if (kind === "departure") return en.pages.calendar.tripDeparture
  if (kind === "arrival") return en.pages.calendar.tripArrival
  return en.pages.calendar.shipmentPickup
}

function shipmentRef(event: CalendarEvent) {
  if (event.kind !== "shipment") return null
  return formatShipmentRef(event.refNo)
}

function EventIcon({ kind }: { kind: CalendarEventKind }) {
  const Icon = icons[kind]
  return <Icon aria-hidden className="size-3 shrink-0" />
}

export function EventChip({ event }: { event: CalendarEvent }) {
  return (
    <EventDialog event={event}>
      <span className="sr-only">
        {eventLabel(event.kind)}
        {shipmentRef(event) ? ` ${shipmentRef(event)}` : ""}.{" "}
      </span>
      <EventIcon kind={event.kind} />
      <span className="truncate">
        {shipmentRef(event) ? <span className="tabular-nums">{shipmentRef(event)} · </span> : null}
        {event.origin} → {event.destination}
      </span>
    </EventDialog>
  )
}

export function EventRow({ event }: { event: CalendarEvent }) {
  return (
    <EventDialog
      event={event}
      tone={false}
      className="flex w-full flex-wrap items-center gap-2 rounded-xl bg-card px-3 py-2 text-left text-sm text-foreground shadow-sm ring-1 ring-foreground/10 hover:bg-muted/40 focus-visible:ring-[#102D35]"
    >
      <span className={cn("inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs", eventTone(event.kind))}>
        <EventIcon kind={event.kind} />
        {eventLabel(event.kind)}
      </span>
      <span className="font-medium">
        {shipmentRef(event) ? <span className="tabular-nums">{shipmentRef(event)} · </span> : null}
        {event.origin} → {event.destination}
      </span>
      <StatusBadge group={event.kind === "shipment" ? "request_status" : "trip_status"} value={event.status} />
      <span className="text-muted-foreground">{formatDate(event.date)}</span>
    </EventDialog>
  )
}

export function MoreEvents({ date, events, hidden }: { date: string; events: CalendarEvent[]; hidden: number }) {
  const copy = en.pages.calendar

  return (
    <Dialog>
      <DialogTrigger
        className="w-full truncate rounded px-0.5 text-left text-[10px] leading-4 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        +{hidden} {copy.more}
        <span className="sr-only">
          {" "}
          {copy.dayEvents}, {formatDate(date)}
        </span>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{formatDate(date)}</DialogTitle>
          <DialogDescription>{copy.dayEvents}</DialogDescription>
        </DialogHeader>
        <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto">
          {events.map((event) => (
            <li
              key={`${event.kind}-${event.id}`}
              className="flex flex-col gap-1 rounded-lg px-2 py-2 ring-1 ring-foreground/10"
            >
              <span className={cn("inline-flex w-fit items-center gap-1 rounded px-1.5 py-0.5 text-xs", eventTone(event.kind))}>
                <EventIcon kind={event.kind} />
                {eventLabel(event.kind)}
              </span>
              <span className="text-sm font-medium">
                {shipmentRef(event) ? <span className="tabular-nums">{shipmentRef(event)} · </span> : null}
                {event.origin} → {event.destination}
              </span>
              <StatusBadge group={event.kind === "shipment" ? "request_status" : "trip_status"} value={event.status} />
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  )
}

function EventDialog({
  event,
  className,
  tone = true,
  children,
}: {
  event: CalendarEvent
  className?: string
  tone?: boolean
  children: ReactNode
}) {
  const copy = en.pages.calendar

  return (
    <Dialog>
      <DialogTrigger
        className={cn(
          "flex w-full min-w-0 cursor-pointer items-center gap-1 rounded px-1 py-px text-left text-[10px] leading-4 focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:outline-none",
          tone && (event.kind === "arrival" ? "focus-visible:ring-[#D8FA57]" : "focus-visible:ring-[#102D35]"),
          tone && eventTone(event.kind),
          className,
        )}
      >
        {children}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="pr-6">
            {shipmentRef(event) ? (
              <span className="tabular-nums">{shipmentRef(event)}</span>
            ) : (
              eventLabel(event.kind)
            )}
          </DialogTitle>
          <DialogDescription>
            {shipmentRef(event) ? `${eventLabel(event.kind)}. ` : null}
            {event.origin} → {event.destination}
          </DialogDescription>
        </DialogHeader>
        <dl className="grid grid-cols-[5rem_1fr] gap-y-2 text-sm">
          <dt className="text-muted-foreground">{copy.date}</dt>
          <dd>{formatDate(event.date)}</dd>
          <dt className="text-muted-foreground">{copy.route}</dt>
          <dd>
            {event.origin} → {event.destination}
          </dd>
          <dt className="text-muted-foreground">{copy.status}</dt>
          <dd>
            <StatusBadge group={event.kind === "shipment" ? "request_status" : "trip_status"} value={event.status} />
          </dd>
        </dl>
      </DialogContent>
    </Dialog>
  )
}
