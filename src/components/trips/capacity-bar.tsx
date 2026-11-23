import { VolumeText } from "@/components/shared/volume"
import type { CapacityAxis } from "@/lib/capacity"
import { formatKg, formatVolume } from "@/lib/format"
import { en } from "@/lib/i18n/en"

const percent = new Intl.NumberFormat("en-GB", {
  style: "percent",
  maximumFractionDigits: 0,
})

function VolumeLabel({ axis }: { axis: CapacityAxis }) {
  const copy = en.pages.trips.capacity
  return (
    <>
      {copy.ownLoad} <VolumeText value={axis.own} />. {copy.booked} <VolumeText value={axis.booked} />. {copy.emptySpace} <VolumeText value={axis.available} />. {copy.fillRate} {formatCapacityShare(axis.fillRate)}.
    </>
  )
}

export function formatCapacityShare(rate: number) {
  if (!Number.isFinite(rate) || rate <= 0) return percent.format(0)
  return percent.format(rate)
}

export function widths(axis: CapacityAxis) {
  if (axis.capacity <= 0) return { own: 0, booked: 0, empty: 0 }
  const own = (axis.own / axis.capacity) * 100
  const booked = (axis.booked / axis.capacity) * 100
  const empty = (axis.available / axis.capacity) * 100
  const sum = own + booked + empty
  const scale = sum > 100 ? 100 / sum : 1
  return { own: own * scale, booked: booked * scale, empty: empty * scale }
}

export function CapacityBar({
  axis,
  kind,
  compact = false,
}: {
  axis: CapacityAxis
  kind: "volume" | "weight"
  compact?: boolean
}) {
  const copy = en.pages.trips.capacity
  const format = kind === "volume" ? formatVolume : formatKg
  const parts = widths(axis)
  const summary = `${copy.ownLoad} ${format(axis.own)}. ${copy.booked} ${format(axis.booked)}. ${copy.emptySpace} ${format(axis.available)}. ${copy.fillRate} ${formatCapacityShare(axis.fillRate)}.`

  return (
    <div className={compact ? "min-w-36 tabular-nums" : "tabular-nums"}>
      {compact ? null : (
        <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
          <span className="font-medium">{kind === "volume" ? copy.volume : copy.weight}</span>
          <span className="text-muted-foreground">
            {copy.fillRate} {formatCapacityShare(axis.fillRate)}
          </span>
        </div>
      )}
      <div className={compact ? "flex items-center gap-2" : undefined}>
        <div
          className="flex h-3 w-full overflow-hidden rounded-full bg-muted ring-1 ring-foreground/10"
          role="img"
          aria-label={summary}
          title={summary}
        >
          <div className="h-full bg-primary" style={{ width: `${parts.own}%` }} />
          <div className="h-full bg-accent ring-1 ring-inset ring-primary" style={{ width: `${parts.booked}%` }} />
        </div>
        {compact ? (
          <span className="shrink-0 text-sm text-muted-foreground">{formatCapacityShare(axis.fillRate)}</span>
        ) : null}
      </div>
      <p className={compact ? "sr-only" : "mt-2 text-sm text-muted-foreground"}>
        {kind === "volume" ? <VolumeLabel axis={axis} /> : summary}
      </p>
    </div>
  )
}
