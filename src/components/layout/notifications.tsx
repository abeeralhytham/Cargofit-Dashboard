"use client"

import { Popover } from "@base-ui/react/popover"
import { Bell } from "lucide-react"

import { Button } from "@/components/ui/button"
import { en } from "@/lib/i18n/en"

export function NotificationsBell() {
  return (
    <Popover.Root>
      <Popover.Trigger
        render={<Button type="button" variant="ghost" size="icon" aria-label={en.shell.notifications} />}
      >
        <Bell />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner align="end" side="bottom" sideOffset={8} className="z-50 outline-none">
          <Popover.Popup className="w-72 max-w-[calc(100vw-2rem)] origin-(--transform-origin) rounded-xl bg-popover text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95">
            <Popover.Title className="border-b px-4 py-3 font-medium">{en.shell.notifications}</Popover.Title>
            <Popover.Description className="px-4 py-8 text-center text-muted-foreground">
              {en.shell.notificationsEmpty}
            </Popover.Description>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
