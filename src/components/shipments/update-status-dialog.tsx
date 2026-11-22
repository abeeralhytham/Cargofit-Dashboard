"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { advanceShipmentStatus } from "@/app/(dashboard)/shipments/[id]/actions"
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { requestStatus } from "@/lib/constants"
import { en } from "@/lib/i18n/en"

export const nextStatus = {
  confirmed: "picked_up",
  picked_up: "in_transit",
  in_transit: "delivered",
} as const

function withStatus(template: string, statusLabel: string) {
  return template.replace("{status}", statusLabel)
}

export function UpdateStatusDialog({
  requestId,
  status,
}: {
  requestId: string
  status: keyof typeof nextStatus
}) {
  const router = useRouter()
  const copy = en.pages.shipmentDetails
  const next = nextStatus[status]
  const nextLabel = requestStatus[next].label
  const actionLabel = withStatus(copy.updateStatusAction, nextLabel)
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [note, setNote] = useState("")

  function onOpenChange(nextOpen: boolean) {
    if (pending) return
    setOpen(nextOpen)
    if (!nextOpen) setNote("")
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const trimmed = note.trim()
    if (!trimmed) {
      toast.error(copy.updateStatusErrors.noteRequired)
      return
    }

    setPending(true)
    try {
      const result = await advanceShipmentStatus(requestId, status, trimmed)
      if (!result.ok) {
        toast.error(result.message)
        if (result.stale) {
          setNote("")
          setOpen(false)
          router.refresh()
        }
        return
      }
      setNote("")
      setOpen(false)
      toast.success(copy.updateStatusSuccess)
      router.refresh()
    } catch (error) {
      const message = error instanceof Error ? error.message : copy.updateStatusErrors.noFurther
      toast.error(message)
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button type="button" />}>
        {actionLabel}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{copy.updateStatusTitle}</DialogTitle>
          <DialogDescription>
            {withStatus(copy.updateStatusDescription, nextLabel)}
          </DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={onSubmit}>
          <div className="flex flex-col gap-2">
            <Label htmlFor="update-status-note">{copy.note}</Label>
            <Input
              id="update-status-note"
              name="note"
              value={note}
              placeholder={copy.updateStatusNotePlaceholder}
              disabled={pending}
              required
              onChange={(event) => setNote(event.target.value)}
            />
          </div>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" disabled={pending} />}>
              {copy.updateStatusDismiss}
            </DialogClose>
            <Button type="submit" disabled={pending || note.trim().length === 0}>
              {pending ? copy.updateStatusPending : withStatus(copy.updateStatusConfirm, nextLabel)}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
