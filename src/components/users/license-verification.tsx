"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { setLicenseVerification, type LicenseActionError } from "@/app/(dashboard)/users/[id]/actions"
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

export function LicenseVerification({
  userId,
  licenseNumber,
  verified,
  preview = false,
}: {
  userId: string
  licenseNumber: string
  verified: boolean
  preview?: boolean
}) {
  const router = useRouter()
  const copy = en.pages.userDetails
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  function messageFor(error: LicenseActionError) {
    if (error === "unavailable") return copy.previewBlocked
    return copy.licenseErrors[error]
  }

  function onOpenChange(nextOpen: boolean) {
    if (pending) return
    setOpen(nextOpen)
    if (nextOpen) setActionError(null)
  }

  async function confirm() {
    if (pending) return
    if (preview) {
      setActionError(copy.previewBlocked)
      toast.error(copy.previewBlocked)
      return
    }

    setPending(true)
    setActionError(null)
    try {
      const result = await setLicenseVerification(userId, !verified)
      if (!result.ok) {
        const message = messageFor(result.error)
        setActionError(message)
        toast.error(message)
        return
      }

      setOpen(false)
      toast.success(verified ? copy.removedSuccess : copy.verifiedSuccess)
      router.refresh()
    } catch {
      setActionError(copy.licenseErrors.failed)
      toast.error(copy.licenseErrors.failed)
    } finally {
      setPending(false)
    }
  }

  const label = verified ? copy.removeVerification : copy.verifyLicence
  const title = verified ? copy.removeTitle : copy.verifyTitle

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger
        render={<Button variant={verified ? "outline" : "default"} className="mt-3" disabled={pending} />}
      >
        {label}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{verified ? copy.removeDescription : copy.verifyReminder}</DialogDescription>
        </DialogHeader>
        <p className="text-sm">
          <span className="text-muted-foreground">{copy.licenseNumber}</span>
          <span className="mt-0.5 block font-medium text-[#102D35]">{licenseNumber}</span>
        </p>
        {actionError ? <p className="text-sm text-destructive">{actionError}</p> : null}
        {preview ? <p className="text-sm text-muted-foreground">{copy.previewBlocked}</p> : null}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" disabled={pending} />}>{copy.cancel}</DialogClose>
          <Button onClick={confirm} disabled={pending || preview}>
            {pending ? copy.saving : copy.confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
