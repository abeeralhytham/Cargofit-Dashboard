"use client"

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts"

import { EmptyState } from "@/components/shared/empty-state"
import { requestStatus } from "@/lib/constants"
import { en } from "@/lib/i18n/en"
import type { OverviewStatusCount } from "@/lib/queries/stats"
import { cn } from "@/lib/utils"

/** Petrol mixes stay on the #102D35 scale. Cancelled uses the existing destructive token. */
const fills: Record<OverviewStatusCount["status"], string> = {
  open: "#E8F7F5",
  offered: "#ABB6B8",
  confirmed: "#102D35",
  picked_up: "#4C6268",
  in_transit: "#7C8C90",
  delivered: "#D8FA57",
  cancelled: "var(--destructive)",
}

function StatusTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: Array<{ name?: string; value?: number }>
}) {
  const item = payload?.[0]
  if (!active || !item) return null

  return (
    <div className="rounded-lg bg-[#102D35] px-2.5 py-1.5 text-xs text-[#E8F7F5] shadow-sm">
      <p>{item.name}</p>
      <p className="font-medium">
        {en.pages.overview.requestCount}: {item.value}
      </p>
    </div>
  )
}

export function ShipmentsStatusChart({ counts }: { counts: OverviewStatusCount[] }) {
  const copy = en.pages.overview
  const total = counts.reduce((sum, item) => sum + item.count, 0)
  const slices = counts
    .filter((item) => item.count > 0)
    .map((item) => ({
      status: item.status,
      count: item.count,
      label: requestStatus[item.status].label,
      fill: fills[item.status],
    }))

  return (
    <section className="@container min-w-0 overflow-hidden rounded-xl bg-card text-card-foreground shadow-sm ring-1 ring-foreground/10">
      <div className="border-b px-4 py-3">
        <h2 className="text-base font-medium">{copy.statusTitle}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{copy.statusDescription}</p>
      </div>
      {total === 0 ? (
        <div className="p-3">
          <EmptyState compact title={copy.emptyTitle} description={copy.statusEmptyDescription} />
        </div>
      ) : (
        <div className="grid items-center gap-4 p-4 @min-[24rem]:grid-cols-[11rem_minmax(0,1fr)]">
          <div className="relative mx-auto h-44 w-full max-w-44" role="img" aria-label={copy.statusTitle}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={slices}
                  dataKey="count"
                  nameKey="label"
                  innerRadius={50}
                  outerRadius={74}
                  paddingAngle={2}
                  stroke="#ffffff"
                >
                  {slices.map((slice) => (
                    <Cell
                      key={slice.status}
                      fill={slice.fill}
                      stroke={slice.status === "open" ? "#102D35" : "#ffffff"}
                    />
                  ))}
                </Pie>
                <Tooltip content={<StatusTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <p className="text-2xl font-semibold tracking-tight text-[#102D35]">{total}</p>
              <p className="text-[11px] text-muted-foreground">{copy.requestCount}</p>
            </div>
          </div>
          <ul className="flex min-w-0 flex-col gap-1">
            {counts.map((item) => (
              <li key={item.status} className="flex min-w-0 items-center gap-2 text-sm leading-5">
                <span
                  className={cn("size-2.5 shrink-0 rounded-sm", item.status === "open" && "ring-1 ring-[#102D35]")}
                  style={{ backgroundColor: fills[item.status] }}
                  aria-hidden
                />
                <span className="min-w-0 flex-1">{requestStatus[item.status].label}</span>
                <span className="font-medium tabular-nums text-[#102D35]">{item.count}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
