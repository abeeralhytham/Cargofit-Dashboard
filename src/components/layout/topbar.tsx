"use client"

import { usePathname } from "next/navigation"

import { MobileNav } from "@/components/layout/mobile-nav"
import { titleForPath } from "@/components/layout/nav-items"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { en } from "@/lib/i18n/en"

export function Topbar({ email }: { email: string }) {
  const pathname = usePathname()

  return (
    <header className="flex h-14 items-center gap-3 border-b px-4">
      <MobileNav />
      <h1 className="truncate text-base font-semibold">{titleForPath(pathname)}</h1>
      <div className="ml-auto">
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" />}>
            {email}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{email}</DropdownMenuLabel>
            <form action="/auth/sign-out" method="post">
              <DropdownMenuItem render={<button type="submit" className="w-full" />}>
                {en.shell.signOut}
              </DropdownMenuItem>
            </form>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
