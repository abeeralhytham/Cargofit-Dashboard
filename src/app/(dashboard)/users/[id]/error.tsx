"use client"

import { useEffect } from "react"

import { Button } from "@/components/ui/button"
import { en } from "@/lib/i18n/en"

export default function UserDetailsError({
  error,
  retry,
}: {
  error: unknown
  retry: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  const message = error instanceof Error ? error.message : en.pages.userDetails.errorFallback

  return (
    <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed px-6 py-16">
      <p className="text-sm font-medium">{en.pages.userDetails.errorTitle}</p>
      <p className="max-w-md text-sm text-muted-foreground">{message}</p>
      <Button variant="outline" onClick={() => retry()}>
        {en.pages.userDetails.retry}
      </Button>
    </div>
  )
}
