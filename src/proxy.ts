import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

import { hasPreviewSession, previewCookieName } from "@/lib/preview"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import { getSupabaseEnv } from "@/lib/supabase/env"

export async function proxy(request: NextRequest) {
  // PREVIEW: skip Supabase entirely until the public keys exist
  if (!isSupabaseConfigured()) {
    return previewGate(request)
  }

  const { url, key } = getSupabaseEnv()
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value)
        })
        supabaseResponse = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options)
        })
        Object.entries(headers).forEach(([header, value]) => {
          supabaseResponse.headers.set(header, value)
        })
      },
    },
  })

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user && !isPublicPath(request.nextUrl.pathname)) {
    const redirectUrl = request.nextUrl.clone()
    redirectUrl.pathname = "/login"
    redirectUrl.search = ""
    return copySession(supabaseResponse, NextResponse.redirect(redirectUrl))
  }

  return supabaseResponse
}

// PREVIEW: /login and /auth/* stay open; every other route needs the preview cookie
export function previewGate(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (pathname === "/login" || pathname.startsWith("/auth/")) {
    return NextResponse.next()
  }

  if (!hasPreviewSession(request.cookies.get(previewCookieName)?.value)) {
    const redirectUrl = request.nextUrl.clone()
    redirectUrl.pathname = "/login"
    redirectUrl.search = ""
    return NextResponse.redirect(redirectUrl)
  }

  return NextResponse.next()
}

export function isPublicPath(pathname: string) {
  return pathname === "/login" || pathname.startsWith("/auth/sign-out")
}

function copySession(from: NextResponse, to: NextResponse) {
  from.cookies.getAll().forEach((cookie) => {
    to.cookies.set(cookie)
  })
  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = from.headers.get(header)
    if (value) to.headers.set(header, value)
  }
  return to
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
}
