/**
 * @jest-environment node
 */
import { describe, expect, it } from "@jest/globals"
import { NextRequest } from "next/server"

import { previewCookieName, previewCookieValue } from "@/lib/preview"
import { isPublicPath, previewGate } from "@/proxy"

function withEnv(
  values: Partial<Record<"NODE_ENV" | "NEXT_PUBLIC_SUPABASE_URL" | "NEXT_PUBLIC_SUPABASE_ANON_KEY", string | undefined>>,
  run: () => void,
) {
  const saved = new Map<string, string | undefined>()
  try {
    for (const [key, value] of Object.entries(values)) {
      saved.set(key, process.env[key])
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
    run()
  } finally {
    for (const [key, value] of saved) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
}

function request(path: string, cookie?: string) {
  const headers = new Headers()
  if (cookie) headers.set("cookie", `${previewCookieName}=${cookie}`)
  return new NextRequest(new URL(path, "http://localhost"), { headers })
}

function continues(path: string, cookie?: string) {
  const response = previewGate(request(path, cookie))
  expect(response.headers.get("x-middleware-next")).toBe("1")
  expect(response.headers.get("location")).toBeNull()
}

function redirectsToLogin(path: string, cookie?: string) {
  const response = previewGate(request(path, cookie))
  expect(response.status).toBe(307)
  const location = response.headers.get("location")
  expect(location).not.toBeNull()
  const url = new URL(location!)
  expect(url.pathname).toBe("/login")
  expect(url.search).toBe("")
}

const previewAllowed = {
  NODE_ENV: "development",
  NEXT_PUBLIC_SUPABASE_URL: undefined,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: undefined,
} as const

describe("previewGate", () => {
  it("UT-D92 leaves /login open with no preview cookie", () => {
    withEnv(previewAllowed, () => {
      continues("/login")
      continues("/login?next=/shipments")
      redirectsToLogin("/login/extra")
      redirectsToLogin("/Login")
    })
  })

  it("UT-D93 lets every /auth path through, including paths isPublicPath keeps private", () => {
    withEnv(previewAllowed, () => {
      const open = ["/auth/sign-out", "/auth/sign-out/callback", "/auth/preview", "/auth/anything"]
      for (const path of open) continues(path)
      expect(isPublicPath("/auth/preview")).toBe(false)
      expect(isPublicPath("/auth/anything")).toBe(false)
      expect(isPublicPath("/auth/sign-out")).toBe(true)
      redirectsToLogin("/auth")
    })
  })

  it("UT-D94 sends a private path to login unless the preview cookie is present", () => {
    withEnv(previewAllowed, () => {
      redirectsToLogin("/shipments?page=2")
      redirectsToLogin("/", "other")
      continues("/shipments?page=2", previewCookieValue)
      continues("/", previewCookieValue)
      continues("/users/abc", previewCookieValue)
    })
  })

  it("UT-D95 still redirects a private path when preview is not allowed", () => {
    withEnv(
      { NODE_ENV: "production", NEXT_PUBLIC_SUPABASE_URL: undefined, NEXT_PUBLIC_SUPABASE_ANON_KEY: undefined },
      () => {
        continues("/login")
        continues("/auth/preview")
        redirectsToLogin("/shipments", previewCookieValue)
      },
    )
    withEnv(
      {
        NODE_ENV: "development",
        NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
      },
      () => {
        redirectsToLogin("/", previewCookieValue)
      },
    )
  })
})
