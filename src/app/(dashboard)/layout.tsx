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
import { createClient } from "@/lib/supabase/server"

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
      <div className="flex min-h-screen min-w-0 flex-col overflow-x-clip">
        <PreviewBanner />
        <div className="flex min-h-0 min-w-0 flex-1">
          <Sidebar name={previewEmail} />
          <div className="flex min-w-0 flex-1 flex-col">
            <Topbar name={previewEmail} />
            <DashboardMain>{children}</DashboardMain>
          </div>
        </div>
      </div>
    )
  }

  const { user, isAdmin } = await getAdminUser()

  if (!user) redirect("/login")
  if (!isAdmin) redirect(notAdminRedirect)

  const email = user.email ?? en.shell.account
  const name = await profileName(user.id, email)

  return (
    <div className="flex min-h-screen min-w-0 overflow-x-clip">
      <Sidebar name={name} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar name={name} />
        <DashboardMain>{children}</DashboardMain>
      </div>
    </div>
  )
}

async function profileName(userId: string, email: string) {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase.from("profiles").select("full_name").eq("id", userId).maybeSingle()
    if (error || !data || typeof data !== "object") return email
    const fullName = (data as { full_name?: unknown }).full_name
    if (typeof fullName === "string" && fullName.trim()) return fullName.trim()
  } catch {
    // The sidebar still shows the email when the profile name cannot be read.
  }
  return email
}

function DashboardMain({ children }: { children: ReactNode }) {
  return (
    <main className="min-w-0 flex-1">
      <div className="mx-auto w-full max-w-[1600px] px-3 py-4 sm:px-4 lg:px-6">{children}</div>
    </main>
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
