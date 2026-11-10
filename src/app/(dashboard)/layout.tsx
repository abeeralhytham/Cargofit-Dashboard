import { Suspense, type ReactNode } from "react"
import { redirect } from "next/navigation"
import { connection } from "next/server"

import { cookies } from "next/headers"

import { Sidebar } from "@/components/layout/sidebar"
import { Topbar } from "@/components/layout/topbar"
import { PreviewBanner } from "@/components/shared/preview-banner"
import { Skeleton } from "@/components/ui/skeleton"
import { en } from "@/lib/i18n/en"
import { hasPreviewSession, previewCookieName, previewEmail } from "@/lib/preview"
import { getAdminUser, notAdminRedirect } from "@/lib/supabase/auth"
import { isSupabaseConfigured } from "@/lib/supabase/config"

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<DashboardFallback />}>
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  )
}

async function DashboardShell({ children }: { children: ReactNode }) {
  await connection()

  // PREVIEW: skip getUser and is_admin until the public keys exist
  if (!isSupabaseConfigured()) {
    const cookieStore = await cookies()
    if (!hasPreviewSession(cookieStore.get(previewCookieName)?.value)) {
      redirect("/login")
    }

    return (
      <div className="flex min-h-screen flex-col">
        <PreviewBanner />
        <div className="flex min-h-0 flex-1">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <Topbar email={previewEmail} />
            <main className="flex-1 p-4 md:p-6">{children}</main>
          </div>
        </div>
      </div>
    )
  }

  const { user, isAdmin } = await getAdminUser()

  if (!user) redirect("/login")
  if (!isAdmin) redirect(notAdminRedirect)

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar email={user.email ?? en.shell.account} />
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  )
}

function DashboardFallback() {
  return (
    <div className="flex min-h-screen">
      <div className="hidden w-60 border-r p-4 md:block">
        <Skeleton className="h-6 w-32" />
      </div>
      <div className="flex-1 p-6">
        <Skeleton className="h-8 w-48" />
      </div>
    </div>
  )
}
