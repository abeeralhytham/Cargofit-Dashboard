"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { isOverviewDemoAvailable, overviewDemoCookieName } from "@/lib/overview-demo"
import { getAdminUser } from "@/lib/supabase/auth"

export async function setOverviewDemo(enabled: boolean) {
  if (!isOverviewDemoAvailable()) {
    throw new Error("Demo mode is not available.")
  }

  const { isAdmin } = await getAdminUser()
  if (!isAdmin) {
    redirect("/login")
  }

  const cookieStore = await cookies()
  if (enabled) {
    cookieStore.set(overviewDemoCookieName, "1", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    })
  } else {
    cookieStore.delete(overviewDemoCookieName)
  }

  redirect("/")
}
