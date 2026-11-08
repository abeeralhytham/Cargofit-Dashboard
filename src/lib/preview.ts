import { isSupabaseConfigured } from "@/lib/supabase/config"

export const previewCookieName = "cargofit_preview"
export const previewCookieValue = "admin"
export const previewEmail = "preview@cargofit.local"

export function isPreviewAllowed() {
  return !isSupabaseConfigured() && process.env.NODE_ENV !== "production"
}

export function hasPreviewSession(cookieValue: string | undefined) {
  return isPreviewAllowed() && cookieValue === previewCookieValue
}

export function previewCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
  }
}
