"use server"

import { revalidatePath } from "next/cache"

import { isPreviewAllowed } from "@/lib/preview"
import { getAdminUser } from "@/lib/supabase/auth"
import { createClient } from "@/lib/supabase/server"

import { mapLicenseError, type LicenseActionError } from "./action-helpers"

export type { LicenseActionError }

export type LicenseActionResult = { ok: true } | { ok: false; error: LicenseActionError }

export async function setLicenseVerification(userId: string, verified: boolean): Promise<LicenseActionResult> {
  if (isPreviewAllowed()) return { ok: false, error: "unavailable" }

  const { isAdmin } = await getAdminUser()
  if (!isAdmin) return { ok: false, error: "notAllowed" }

  try {
    const supabase = await createClient()
    const { error } = await supabase.rpc("set_license_verification", {
      p_user: userId,
      p_verified: verified,
    })

    if (error) return { ok: false, error: mapLicenseError(error.message) }

    revalidatePath(`/users/${userId}`)
    revalidatePath("/users")
    return { ok: true }
  } catch {
    return { ok: false, error: "failed" }
  }
}
