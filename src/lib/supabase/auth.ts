import { createClient } from "@/lib/supabase/server"

export const notAdminRedirect = `/auth/sign-out?next=${encodeURIComponent("/login?error=not-admin")}`

export async function getAdminUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { user: null, isAdmin: false }
  }

  const { data, error } = await supabase.rpc("is_admin")

  return { user, isAdmin: !error && data === true }
}
