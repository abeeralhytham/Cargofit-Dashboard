/**
 * @jest-environment node
 */
import { describe, expect, it } from "@jest/globals"
import { isOverviewDemoAvailable } from "../overview-demo"
import { hasPreviewSession, isPreviewAllowed, previewCookieValue } from "../preview"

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

describe("preview access", () => {
  it("UT-D59 allows preview when Supabase is not configured and the app is not in production", () => {
    withEnv({ NODE_ENV: "development", NEXT_PUBLIC_SUPABASE_URL: undefined, NEXT_PUBLIC_SUPABASE_ANON_KEY: undefined }, () => {
      expect(isPreviewAllowed()).toBe(true)
    })
    withEnv({ NODE_ENV: "test", NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: undefined }, () => {
      expect(isPreviewAllowed()).toBe(true)
    })
    withEnv({ NODE_ENV: "development", NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_ANON_KEY: "" }, () => {
      expect(isPreviewAllowed()).toBe(true)
    })
  })

  it("UT-D60 blocks preview in production and when both Supabase values are set", () => {
    withEnv({ NODE_ENV: "production", NEXT_PUBLIC_SUPABASE_URL: undefined, NEXT_PUBLIC_SUPABASE_ANON_KEY: undefined }, () => {
      expect(isPreviewAllowed()).toBe(false)
    })
    withEnv(
      {
        NODE_ENV: "development",
        NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
      },
      () => {
        expect(isPreviewAllowed()).toBe(false)
      },
    )
  })

  it("UT-D61 accepts only the preview cookie while preview is allowed", () => {
    withEnv({ NODE_ENV: "development", NEXT_PUBLIC_SUPABASE_URL: undefined, NEXT_PUBLIC_SUPABASE_ANON_KEY: undefined }, () => {
      expect(hasPreviewSession(previewCookieValue)).toBe(true)
      expect(hasPreviewSession("admin ")).toBe(false)
      expect(hasPreviewSession(undefined)).toBe(false)
      expect(hasPreviewSession("")).toBe(false)
    })
  })

  it("UT-D62 rejects the preview cookie when preview is not allowed", () => {
    withEnv({ NODE_ENV: "production", NEXT_PUBLIC_SUPABASE_URL: undefined, NEXT_PUBLIC_SUPABASE_ANON_KEY: undefined }, () => {
      expect(hasPreviewSession(previewCookieValue)).toBe(false)
    })
    withEnv(
      {
        NODE_ENV: "development",
        NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
      },
      () => {
        expect(hasPreviewSession(previewCookieValue)).toBe(false)
      },
    )
  })
})

describe("overview demo", () => {
  it("UT-D63 is available only when NODE_ENV is development", () => {
    withEnv({ NODE_ENV: "development" }, () => {
      expect(isOverviewDemoAvailable()).toBe(true)
    })
    withEnv({ NODE_ENV: "production" }, () => {
      expect(isOverviewDemoAvailable()).toBe(false)
    })
    withEnv({ NODE_ENV: "test" }, () => {
      expect(isOverviewDemoAvailable()).toBe(false)
    })
  })
})
