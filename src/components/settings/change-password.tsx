"use client"

import { useState, type FormEvent } from "react"

import { changePassword, type PasswordChangeResult } from "@/app/(dashboard)/settings/password-action"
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

const messages: Record<Exclude<PasswordChangeResult, { ok: true }>["error"], string> = {
  mismatch: en.pages.settings.passwordMismatch,
  current: en.pages.settings.passwordCurrent,
  weak: en.pages.settings.passwordWeak,
  unavailable: en.pages.settings.passwordUnavailable,
  failed: en.pages.settings.passwordFailed,
}

export function ChangePassword({ enabled }: { enabled: boolean }) {
  const copy = en.pages.settings
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")

  function resetFields() {
    setCurrentPassword("")
    setNewPassword("")
    setConfirmPassword("")
    setError(null)
  }

  function onOpenChange(next: boolean) {
    if (pending) return
    setOpen(next)
    if (!next) resetFields()
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || !enabled) return
    setError(null)

    if (newPassword !== confirmPassword) {
      setError(copy.passwordMismatch)
      return
    }

    setPending(true)
    try {
      const result = await changePassword({ currentPassword, newPassword, confirmPassword })
      if (!result.ok) {
        setError(messages[result.error])
        return
      }
      resetFields()
      setOpen(false)
      setSuccess(true)
    } catch {
      setError(copy.passwordFailed)
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="rounded-xl bg-card p-4 text-card-foreground shadow-sm ring-1 ring-foreground/10 md:p-5">
      <h2 className="text-base font-medium text-[#102D35]">{copy.securityTitle}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{enabled ? copy.securityDescription : copy.passwordUnavailable}</p>
      {success ? (
        <p className="mt-3 text-sm font-medium text-[#102D35]" role="status">
          {copy.passwordSuccess}
        </p>
      ) : null}
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogTrigger
          render={<Button type="button" className="mt-4" disabled={!enabled} />}
        >
          {copy.changePassword}
        </DialogTrigger>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{copy.passwordTitle}</DialogTitle>
            <DialogDescription>{copy.passwordDescription}</DialogDescription>
          </DialogHeader>
          <form className="flex flex-col gap-4" onSubmit={onSubmit}>
            {error ? (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            ) : null}
            <PasswordField
              id="current-password"
              label={copy.currentPassword}
              autoComplete="current-password"
              value={currentPassword}
              onChange={setCurrentPassword}
              disabled={pending}
            />
            <PasswordField
              id="new-password"
              label={copy.newPassword}
              autoComplete="new-password"
              hint={copy.passwordHint}
              value={newPassword}
              onChange={setNewPassword}
              disabled={pending}
            />
            <PasswordField
              id="confirm-password"
              label={copy.confirmPassword}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              disabled={pending}
            />
            <DialogFooter>
              <DialogClose render={<Button type="button" variant="outline" disabled={pending} />}>
                {en.shell.cancel}
              </DialogClose>
              <Button type="submit" disabled={pending}>
                {pending ? copy.updatingPassword : copy.updatePassword}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  )
}

function PasswordField({
  id,
  label,
  autoComplete,
  hint,
  value,
  onChange,
  disabled,
}: {
  id: string
  label: string
  autoComplete: "current-password" | "new-password"
  hint?: string
  value: string
  onChange: (value: string) => void
  disabled: boolean
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="password"
        autoComplete={autoComplete}
        required
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      />
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  )
}
