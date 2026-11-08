import { en } from "@/lib/i18n/en"

export function PreviewBanner() {
  return (
    <p className="border-b bg-muted px-4 py-2 text-center text-sm text-muted-foreground">
      {en.preview.banner}
    </p>
  )
}
