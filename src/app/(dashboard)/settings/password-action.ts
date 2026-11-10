"use server"

import { isPreviewAllowed } from "@/lib/preview"
import { getAdminUser } from "@/lib/supabase/auth"
import { createClient } from "@/lib/supabase/server"

/** GoTrue's default minimum. A stricter project setting is still rejected by Supabase. */
const MIN_PASSWORD_LENGTH = 6

export type PasswordChangeResult =
  | { ok: true }
  | { ok: false; error: "mismatch" | "current" | "weak" | "unavailable" | "failed" }

export async function changePassword(input: {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}): Promise<PasswordChangeResult> {
  if (isPreviewAllowed()) return { ok: false, error: "unavailable" }
  if (input.newPassword !== input.confirmPassword) return { ok: false, error: "mismatch" }
  if (!input.currentPassword || input.newPassword.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: "weak" }
  }

  try {
    const { user, isAdmin } = await getAdminUser()
    const email = user?.email?.trim()
    if (!user || !isAdmin || !email) return { ok: false, error: "failed" }

    const supabase = await createClient()
    const { error: reauthError } = await supabase.auth.signInWithPassword({
      email,
      password: input.currentPassword,
    })
    if (reauthError) return { ok: false, error: "current" }

    const { error: updateError } = await supabase.auth.updateUser({ password: input.newPassword })
    if (updateError) return { ok: false, error: isWeakPassword(updateError) ? "weak" : "failed" }

    return { ok: true }
  } catch {
    return { ok: false, error: "failed" }
  }
}

function isWeakPassword(error: unknown) {
  if (!error || typeof error !== "object") return false
  const value = error as { code?: unknown; name?: unknown }
  return value.code === "weak_password" || value.name === "AuthWeakPasswordError"
}
