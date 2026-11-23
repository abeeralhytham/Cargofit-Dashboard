"use client"

import { useState } from "react"
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

import { EmptyState } from "@/components/shared/empty-state"
import { en } from "@/lib/i18n/en"
import type { OverviewTrendPoint } from "@/lib/queries/stats"
import { cn } from "@/lib/utils"

function dayLabel(value: string) {
  const [year, month, day] = value.split("-").map(Number)
  if (!year || !month || !day) return value
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Riyadh",
  }).format(new Date(Date.UTC(year, month - 1, day)))
}

function TrendTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: Array<{ payload?: OverviewTrendPoint }>
}) {
  const point = payload?.[0]?.payload
  if (!active || !point) return null

  return (
    <div className="rounded-lg bg-[#102D35] px-2.5 py-1.5 text-xs text-[#E8F7F5] shadow-sm">
      <p>{dayLabel(point.date)}</p>
      <p className="font-medium">
        {en.pages.overview.requestCount}: {point.count}
      </p>
    </div>
  )
}

export function ShipmentsOverviewChart({ points }: { points: OverviewTrendPoint[] }) {
  const [range, setRange] = useState<7 | 30>(7)
  const copy = en.pages.overview
  const visible = points.slice(range === 7 ? -7 : -30)
  const total = visible.reduce((sum, point) => sum + point.count, 0)

  return (
    <section className="min-w-0 overflow-hidden rounded-xl bg-card text-card-foreground shadow-sm ring-1 ring-foreground/10">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-base font-medium">{copy.trendTitle}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{copy.trendDescription}</p>
        </div>
        <div role="group" aria-label={copy.rangeLabel} className="flex rounded-lg bg-[#E8F7F5] p-0.5">
          {(
            [
              [7, copy.last7Days],
              [30, copy.last30Days],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={range === value}
              onClick={() => setRange(value)}
              className={cn(
                "rounded-md px-2 py-1 text-xs font-medium text-[#102D35] focus-visible:ring-2 focus-visible:ring-[#102D35] focus-visible:outline-none",
                range === value && "bg-[#102D35] text-[#E8F7F5]",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {total === 0 ? (
        <div className="p-3">
          <EmptyState compact title={copy.emptyTitle} description={copy.trendEmptyDescription} />
        </div>
      ) : (
        <div className="h-52 min-w-0 px-2 pt-3 pb-2" role="img" aria-label={copy.trendTitle}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={visible} margin={{ top: 12, right: 12, left: 0, bottom: 4 }}>
              <CartesianGrid stroke="#102D3514" vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={dayLabel}
                tick={{ fontSize: 11, fill: "#102D35" }}
                axisLine={false}
                tickLine={false}
                interval={range === 30 ? 4 : 0}
                minTickGap={8}
              />
              <YAxis
                allowDecimals={false}
                width={32}
                tick={{ fontSize: 11, fill: "#102D35" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<TrendTooltip />} />
              <Line
                type="monotone"
                dataKey="count"
                name={copy.requestCount}
                stroke="#102D35"
                strokeWidth={2}
                dot={{ r: 3, fill: "#D8FA57", stroke: "#102D35", strokeWidth: 1 }}
                activeDot={{ r: 4, fill: "#D8FA57", stroke: "#102D35" }}
              />
            </LineChart>
          </ResponsiveContainer>
          <ul className="sr-only">
            {visible.map((point) => (
              <li key={point.date}>
                {dayLabel(point.date)}: {point.count}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
