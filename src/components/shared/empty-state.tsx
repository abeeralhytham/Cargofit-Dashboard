import { InboxIcon } from "lucide-react"

import { cn } from "@/lib/utils"

export function EmptyState({
  title,
  description,
  compact = false,
}: {
  title: string
  description?: string
  compact?: boolean
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed text-center",
        compact ? "px-4 py-8" : "px-6 py-16",
      )}
    >
      <InboxIcon className={cn("text-muted-foreground", compact ? "mb-2 size-6" : "mb-3 size-8")} />
      <p className="text-sm font-medium">{title}</p>
      {description ? (
        <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p>
      ) : null}
    </div>
  )
}
