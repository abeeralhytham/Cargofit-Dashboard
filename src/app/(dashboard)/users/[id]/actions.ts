"use server"

import { revalidatePath } from "next/cache"

import { isPreviewAllowed } from "@/lib/preview"
import { createClient } from "@/lib/supabase/server"

export type LicenseActionError = "notCarrier" | "notAllowed" | "notFound" | "unavailable" | "failed"

export type LicenseActionResult = { ok: true } | { ok: false; error: LicenseActionError }

export async function setLicenseVerification(userId: string, verified: boolean): Promise<LicenseActionResult> {
  if (isPreviewAllowed()) return { ok: false, error: "unavailable" }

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

function mapLicenseError(message: string): LicenseActionError {
  if (message.includes("Only a carrier with a licence number can be verified")) return "notCarrier"
  if (message.includes("User not found")) return "notFound"
  if (message.includes("Not allowed")) return "notAllowed"
  return "failed"
}
