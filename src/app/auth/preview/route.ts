import { NextResponse, type NextRequest } from "next/server"

import {
  isPreviewAllowed,
  previewCookieName,
  previewCookieOptions,
  previewCookieValue,
} from "@/lib/preview"

export function POST(request: NextRequest) {
  // PREVIEW: this route does not exist once keys are set or in production
  if (!isPreviewAllowed()) {
    return new NextResponse(null, { status: 404 })
  }

  const response = NextResponse.redirect(new URL("/", request.url))
  response.cookies.set(previewCookieName, previewCookieValue, previewCookieOptions())
  return response
}
