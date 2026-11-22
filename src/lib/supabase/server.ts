import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { connection } from "next/server"

import { isSupabaseConfigured } from "@/lib/supabase/config"
import { getSupabaseEnv } from "@/lib/supabase/env"
import type { Database } from "@/types/database.types"

export async function createClient() {
  await connection()
  const cookieStore = await cookies()

  // PREVIEW: do not construct a server client when the public keys are missing
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase is not configured.")
  }

  const { url, key } = getSupabaseEnv()

  return createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        } catch {
          // Server Components cannot write cookies. src/proxy.ts refreshes the session.
        }
      },
    },
  })
}
