import { createBrowserClient } from "@supabase/ssr"

import { isSupabaseConfigured } from "@/lib/supabase/config"
import { getSupabaseEnv } from "@/lib/supabase/env"

export function createClient() {
  // PREVIEW: do not construct a browser client when the public keys are missing
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase is not configured.")
  }

  const { url, key } = getSupabaseEnv()
  return createBrowserClient(url, key)
}
