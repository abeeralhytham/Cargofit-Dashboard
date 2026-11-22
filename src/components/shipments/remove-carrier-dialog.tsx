"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { removeCarrier } from "@/app/(dashboard)/shipments/[id]/actions"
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

export function RemoveCarrierDialog({ requestId }: { requestId: string }) {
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
      toast.error(copy.removeCarrierErrors.reasonRequired)
      return
    }

    setPending(true)
    try {
      const result = await removeCarrier(requestId, trimmed)
      if (!result.ok) {
        toast.error(result.message)
        return
      }
      setReason("")
      setOpen(false)
      toast.success(copy.removeCarrierSuccess)
      router.refresh()
    } catch (error) {
      const message = error instanceof Error ? error.message : copy.removeCarrierErrors.notConfirmed
      toast.error(message)
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button type="button" variant="outline" />}>
        {copy.removeCarrierAction}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{copy.removeCarrierTitle}</DialogTitle>
          <DialogDescription>{copy.removeCarrierDescription}</DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={onSubmit}>
          <div className="flex flex-col gap-2">
            <Label htmlFor="remove-carrier-reason">{copy.reason}</Label>
            <Input
              id="remove-carrier-reason"
              name="reason"
              value={reason}
              placeholder={copy.removeCarrierReasonPlaceholder}
              disabled={pending}
              required
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" disabled={pending} />}>
              {copy.removeCarrierDismiss}
            </DialogClose>
            <Button type="submit" disabled={pending || reason.trim().length === 0}>
              {pending ? copy.removeCarrierPending : copy.removeCarrierConfirm}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
