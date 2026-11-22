"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { AdminProfile } from "@/components/layout/admin-profile"
import { BrandLogo } from "@/components/layout/brand-logo"
import { isActivePath, navItems } from "@/components/layout/nav-items"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"

export function Sidebar({ name }: { name: string }) {
  return (
    <aside className="sticky top-0 hidden h-svh w-60 shrink-0 flex-col overflow-x-hidden border-r bg-sidebar text-sidebar-foreground md:flex">
      <div className="font-brand px-4 py-5">
        <BrandLogo variant="onDark" className="w-full" priority />
      </div>
      <Separator className="bg-sidebar-border" />
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        <DashboardNav tone="inverse" />
      </div>
      <AdminProfile name={name} tone="inverse" />
    </aside>
  )
}

export function DashboardNav({
  onNavigate,
  tone = "default",
}: {
  onNavigate?: () => void
  tone?: "default" | "inverse"
}) {
  const pathname = usePathname()
  const inverse = tone === "inverse"

  return (
    <nav className="flex flex-col gap-1">
      {navItems.map((item) => {
        const active = isActivePath(pathname, item.href)
        const Icon = item.icon

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-2 rounded-lg px-3 py-2 text-sm",
              active
                ? "bg-sidebar-active font-medium text-sidebar-active-foreground hover:bg-sidebar-active hover:text-sidebar-active-foreground"
                : inverse
                  ? "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
            )}
          >
            <Icon className="size-4 shrink-0" />
            <span className="min-w-0 truncate">{item.title}</span>
          </Link>
        )
      })}
    </nav>
  )
}
