import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

import { previewCookieName, previewCookieOptions } from "@/lib/preview"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import { getSupabaseEnv } from "@/lib/supabase/env"

async function signOut(request: NextRequest) {
  const destination = new URL(safeNextPath(request.nextUrl.searchParams.get("next")), request.url)
  const response = NextResponse.redirect(destination)

  // PREVIEW: Sign out must leave preview mode and return to /login
  response.cookies.set(previewCookieName, "", { ...previewCookieOptions(), maxAge: 0 })

  // PREVIEW: no Supabase client when the public keys are missing
  if (!isSupabaseConfigured()) {
    return response
  }

  const { url, key } = getSupabaseEnv()

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options)
        })
        Object.entries(headers).forEach(([header, value]) => {
          response.headers.set(header, value)
        })
      },
    },
  })

  await supabase.auth.signOut()
  return response
}

function safeNextPath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/login"
  }
  return value
}

export function GET(request: NextRequest) {
  return signOut(request)
}

export function POST(request: NextRequest) {
  return signOut(request)
}
