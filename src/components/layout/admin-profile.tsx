"use client"

import { LogOut } from "lucide-react"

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
import { cn } from "@/lib/utils"

export function AdminProfile({
  name,
  tone = "default",
}: {
  name: string
  tone?: "default" | "inverse"
}) {
  const inverse = tone === "inverse"
  const label = name.trim() || en.shell.account
  const initial = label.charAt(0).toUpperCase()

  return (
    <div
      className={cn(
        "grid shrink-0 grid-cols-[2rem_minmax(0,1fr)_1.75rem] items-center gap-2 border-t px-3 py-3",
        inverse ? "border-sidebar-border" : "border-border",
      )}
    >
      <span
        className={cn(
          "flex size-8 items-center justify-center rounded-full text-sm font-semibold",
          inverse ? "bg-sidebar-foreground text-sidebar" : "bg-primary text-primary-foreground",
        )}
        aria-hidden
      >
        {initial}
      </span>
      <div className="min-w-0">
        <p
          className={cn(
            "truncate text-sm leading-5 font-medium",
            inverse ? "text-sidebar-foreground" : "text-foreground",
          )}
          title={label}
        >
          {label}
        </p>
        <p className={cn("truncate text-xs leading-4", inverse ? "text-sidebar-foreground/80" : "text-muted-foreground")}>
          {en.shell.admin}
        </p>
      </div>
      <Dialog>
        <DialogTrigger
          aria-label={en.shell.signOut}
          className={cn(
            "inline-flex size-7 items-center justify-center rounded-lg border outline-none focus-visible:ring-2 focus-visible:ring-[#D8FA57]",
            inverse
              ? "border-sidebar-active/50 bg-sidebar-active/15 text-sidebar-active hover:bg-sidebar-active/25"
              : "border-sidebar-active bg-sidebar-active/40 text-foreground hover:bg-sidebar-active/70",
          )}
        >
          <LogOut className="size-4" aria-hidden />
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{en.shell.signOutTitle}</DialogTitle>
            <DialogDescription>{en.shell.signOutConfirm}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>{en.shell.cancel}</DialogClose>
            <form action="/auth/sign-out" method="post">
              <Button type="submit">{en.shell.signOut}</Button>
            </form>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
