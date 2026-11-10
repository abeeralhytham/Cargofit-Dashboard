"use client"

import { Calendar } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { MobileNav } from "@/components/layout/mobile-nav"
import { NotificationsBell } from "@/components/layout/notifications"
import { titleForPath } from "@/components/layout/nav-items"
import { Button } from "@/components/ui/button"
import { en } from "@/lib/i18n/en"

export function Topbar({ name }: { name: string }) {
  const pathname = usePathname()

  return (
    <header className="border-b">
      <div className="mx-auto flex h-14 w-full max-w-[1600px] items-center gap-3 px-3 sm:px-4 lg:px-6">
        <MobileNav name={name} />
        <h1 className="min-w-0 flex-1 truncate text-base font-semibold">{titleForPath(pathname)}</h1>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <p className="mr-1 max-w-32 truncate text-sm text-muted-foreground md:hidden">{name}</p>
          <NotificationsBell />
          <Button
            variant="ghost"
            size="icon"
            nativeButton={false}
            render={
              <Link
                href="/calendar"
                aria-label={en.nav.calendar}
                aria-current={pathname === "/calendar" ? "page" : undefined}
              />
            }
          >
            <Calendar />
          </Button>
        </div>
      </div>
    </header>
  )
}
