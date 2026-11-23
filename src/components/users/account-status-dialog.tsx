"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { en } from "@/lib/i18n/en"
import { createClient } from "@/lib/supabase/client"

type AccountStatus = "active" | "suspended"

const accountStatusErrors: Record<string, string> = {
  "Not allowed": en.pages.users.dialog.notAllowed,
  "You cannot change your own account status": en.pages.users.dialog.ownAccount,
  "User not found": en.pages.users.dialog.notFound,
}

function accountStatusMessage(message: string) {
  for (const [raw, text] of Object.entries(accountStatusErrors)) {
    if (message.includes(raw)) return text
  }
  return en.pages.users.dialog.actionFailed
}

export function AccountStatusDialog({
  userId,
  fullName,
  accountStatus,
  preview = false,
  previewActiveShipmentCount = 0,
  triggerClassName,
}: {
  userId: string
  fullName: string
  accountStatus: AccountStatus
  preview?: boolean
  previewActiveShipmentCount?: number
  triggerClassName?: string
}) {
  const router = useRouter()
  const nextStatus: AccountStatus = accountStatus === "active" ? "suspended" : "active"
  const copy = en.pages.users.dialog
  const [open, setOpen] = useState(false)
  const [count, setCount] = useState<number | null>(null)
  const [loadingCount, setLoadingCount] = useState(false)
  const [pending, setPending] = useState(false)
  const [countError, setCountError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  async function onOpenChange(nextOpen: boolean) {
    setOpen(nextOpen)
    setActionError(null)
    if (!nextOpen) return

    setCountError(null)
    if (preview) {
      setCount(previewActiveShipmentCount)
      return
    }

    setLoadingCount(true)
    setCount(null)
    const supabase = createClient()
    const { data, error } = await supabase.rpc("active_shipment_count", { p_user: userId })
    setLoadingCount(false)

    if (error || typeof data !== "number" || !Number.isInteger(data)) {
      setCountError(error?.message || copy.countFailed)
      return
    }

    setCount(data)
  }

  async function confirm() {
    if (preview || count === null || countError) return

    setPending(true)
    setActionError(null)
    const supabase = createClient()
    const { error } = await supabase.rpc("set_account_status", {
      p_user: userId,
      p_status: nextStatus,
    })
    setPending(false)

    if (error) {
      setActionError(accountStatusMessage(error.message))
      return
    }

    setOpen(false)
    router.refresh()
  }

  const label = nextStatus === "suspended" ? en.pages.users.suspend : en.pages.users.reactivate
  const title = nextStatus === "suspended" ? copy.suspendTitle : copy.reactivateTitle
  const confirmDisabled = preview || pending || loadingCount || count === null || countError !== null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger
        render={
          <Button
            variant={nextStatus === "suspended" ? "destructive" : "outline"}
            className={nextStatus === "suspended" ? undefined : triggerClassName}
          />
        }
      >
        {label}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{fullName}</DialogDescription>
        </DialogHeader>
        {loadingCount ? <p className="text-sm text-muted-foreground">{en.shell.loading}</p> : null}
        {count !== null ? (
          <div className="flex flex-col gap-1 text-sm">
            <p>
              {copy.activeShipments}: {count}
            </p>
            <p className="text-muted-foreground">{copy.countDetail}</p>
          </div>
        ) : null}
        {countError ? <p className="text-sm text-destructive">{countError}</p> : null}
        {actionError ? <p className="text-sm text-destructive">{actionError}</p> : null}
        {preview ? <p className="text-sm text-muted-foreground">{copy.previewBlocked}</p> : null}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" disabled={pending} />}>
            {copy.cancel}
          </DialogClose>
          <Button onClick={confirm} disabled={confirmDisabled}>
            {pending ? copy.pending : copy.confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
