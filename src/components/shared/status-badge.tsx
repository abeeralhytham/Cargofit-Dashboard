import { Badge } from "@/components/ui/badge"
import { enumMeta, type EnumName } from "@/lib/constants"

export function StatusBadge({ group, value }: { group: EnumName; value: string }) {
  const entry = (enumMeta[group] as Record<string, { label: string; badge: "default" | "secondary" | "destructive" | "outline" }>)[value]

  if (!entry) {
    return <Badge variant="outline">{value}</Badge>
  }

  return <Badge variant={entry.badge}>{entry.label}</Badge>
}
