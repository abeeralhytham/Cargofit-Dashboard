import { monthRange, type CalendarEventKind } from "@/lib/queries/calendar"

export type CalendarView = "all" | CalendarEventKind

export function parseMonth(value: string | undefined) {
  if (!value || !/^\d{4}-\d{2}$/.test(value)) return null
  const [year, month] = value.split("-").map(Number)
  if (year < 2000 || year > 2100 || month < 1 || month > 12) return null
  return { year, month }
}

export function shiftMonth(year: number, month: number, delta: number) {
  const index = year * 12 + (month - 1) + delta
  return { year: Math.floor(index / 12), month: ((index % 12) + 12) % 12 + 1 }
}

export function parseView(value: string | undefined): CalendarView {
  if (value === "shipment" || value === "departure" || value === "arrival") return value
  return "all"
}

export function calendarHref(month: { year: number; month: number } | null, view: CalendarView) {
  const params = new URLSearchParams()
  if (month) params.set("month", `${month.year}-${String(month.month).padStart(2, "0")}`)
  if (view !== "all") params.set("view", view)
  const query = params.toString()
  return query ? `/calendar?${query}` : "/calendar"
}

export function monthCells(year: number, month: number) {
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
