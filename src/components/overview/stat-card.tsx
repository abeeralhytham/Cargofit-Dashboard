import Link from "next/link"
import type { LucideIcon } from "lucide-react"

import { cn } from "cn"

export function StatCard({
  label,
  value,
  href,
  icon: Icon,
  tone = "default",
  unavailableLabel,
}: {
  label: string
  value: number | null
  href?: string
  icon: LucideIcon
  tone?: "default" | "destructive"
  unavailableLabel: string
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="min-h-10 min-w-0 text-sm leading-5 text-muted-foreground">{label}</p>
        <span
          className={cn(
            "inline-flex size-8 shrink-0 items-center justify-center rounded-lg",
            tone === "destructive" ? "bg-destructive/10 text-destructive" : "bg-[#E8F7F5] text-[#102D35]",
          )}
        >
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      <p
        className={cn(
          "mt-auto pt-2 tracking-tight tabular-nums",
          value == null
            ? "text-base font-medium text-muted-foreground"
            : tone === "destructive"
              ? "text-2xl font-semibold leading-none text-destructive"
              : "text-2xl font-semibold leading-none text-[#102D35]",
        )}
      >
        {value == null ? unavailableLabel : value}
      </p>
    </>
  )

  const className =
    "flex h-full min-h-28 flex-col justify-between rounded-xl border border-[#102D35]/10 bg-card p-3 text-card-foreground shadow-sm ring-1 ring-foreground/10"

  if (href) {
    return (
      <Link
        href={href}
        className={cn(
          className,
          "transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        )}
      >
        {body}
      </Link>
    )
  }

  return <div className={className}>{body}</div>
}
