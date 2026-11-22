"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { cancelShipment } from "@/app/(dashboard)/shipments/[id]/actions"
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
import { en } from "@/lib/i18n/en"

export function CancelShipmentDialog({
  requestId,
  status,
}: {
  requestId: string
  status: "open" | "offered" | "confirmed"
}) {
  const router = useRouter()
  const copy = en.pages.shipmentDetails
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [reason, setReason] = useState("")

  function onOpenChange(next: boolean) {
    if (pending) return
    setOpen(next)
    if (!next) setReason("")
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const trimmed = reason.trim()
    if (!trimmed) {
      toast.error(copy.cancelErrors.reasonRequired)
      return
    }

    setPending(true)
    try {
      const result = await cancelShipment(requestId, trimmed)
      if (!result.ok) {
        toast.error(result.message)
        return
      }
      setReason("")
      setOpen(false)
      toast.success(copy.cancelSuccess)
      router.refresh()
    } catch (error) {
      const message = error instanceof Error ? error.message : copy.cancelErrors.cannotCancel
      toast.error(message)
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button type="button" variant="destructive" />}>
        {copy.cancelAction}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{copy.cancelTitle}</DialogTitle>
          <DialogDescription>{copy.cancelDescription}</DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={onSubmit}>
          {status === "confirmed" ? (
            <p className="text-sm text-destructive" role="alert">
              {copy.cancelConfirmedWarning}
            </p>
          ) : null}
          <div className="flex flex-col gap-2">
            <Label htmlFor="cancel-reason">{copy.reason}</Label>
            <Input
              id="cancel-reason"
              name="reason"
              value={reason}
              placeholder={copy.cancelReasonPlaceholder}
              disabled={pending}
              required
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" disabled={pending} />}>
              {copy.cancelDismiss}
            </DialogClose>
            <Button type="submit" variant="destructive" disabled={pending || reason.trim().length === 0}>
              {pending ? copy.cancelPending : copy.cancelConfirm}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
