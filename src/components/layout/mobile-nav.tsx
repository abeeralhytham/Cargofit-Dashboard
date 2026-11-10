"use client"

import { MenuIcon } from "lucide-react"
import { useState } from "react"

import { AdminProfile } from "@/components/layout/admin-profile"
import { DashboardNav } from "@/components/layout/sidebar"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { en } from "@/lib/i18n/en"

export function MobileNav({ name }: { name: string }) {
  const [open, setOpen] = useState(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={<Button variant="ghost" size="icon" className="md:hidden" />}
      >
        <MenuIcon />
        <span className="sr-only">{en.shell.openMenu}</span>
      </SheetTrigger>
      <SheetContent side="left" className="w-72 max-w-[calc(100vw-1.5rem)] overflow-hidden">
        <SheetHeader>
          <SheetTitle>{en.brand}</SheetTitle>
        </SheetHeader>
        <Separator />
        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          <DashboardNav onNavigate={() => setOpen(false)} />
        </div>
        <AdminProfile name={name} />
      </SheetContent>
    </Sheet>
  )
}
