import { Suspense } from "react"
import { redirect } from "next/navigation"
import { connection } from "next/server"

import { LoginForm } from "@/app/login/login-form"
import { BrandLogo } from "@/components/layout/brand-logo"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { en } from "@/lib/i18n/en"
import { isPreviewAllowed } from "@/lib/preview"
import { getAdminUser, notAdminRedirect } from "@/lib/supabase/auth"
import { isSupabaseConfigured } from "@/lib/supabase/config"

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>
}) {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginScreen searchParams={searchParams} />
    </Suspense>
  )
}

async function LoginScreen({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>
}) {
  await connection()

  // PREVIEW: notice, disabled sign-in form, and the preview button
  if (isPreviewAllowed()) {
    return <LoginCard preview />
  }

  // PREVIEW: production without keys must not call Supabase
  if (!isSupabaseConfigured()) {
    return <LoginCard />
  }

  const params = await searchParams
  const error = Array.isArray(params.error) ? params.error[0] : params.error
  const { user, isAdmin } = await getAdminUser()

  if (user && isAdmin) redirect("/")
  if (user && !isAdmin) redirect(notAdminRedirect)

  return <LoginCard error={error} />
}

function LoginCard({
  preview = false,
  error,
}: {
  preview?: boolean
  error?: string
}) {
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <BrandLogo variant="onLight" className="mb-2 w-full" priority />
          <CardTitle>{en.login.title}</CardTitle>
          <CardDescription>{en.login.description}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {preview ? <p className="text-sm text-muted-foreground">{en.preview.notice}</p> : null}
          {error === "not-admin" ? (
            <p className="text-sm text-destructive">{en.login.notAdmin}</p>
          ) : null}
          <fieldset disabled={preview} className="min-w-0">
            <LoginForm />
          </fieldset>
          {preview ? (
            <form action="/auth/preview" method="post">
              <button
                type="submit"
                className="inline-flex h-8 w-full items-center justify-center rounded-lg bg-primary px-2.5 text-sm font-medium text-primary-foreground"
              >
                {en.preview.enter}
              </button>
            </form>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}

function LoginFallback() {
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <Skeleton className="h-64 w-full max-w-sm" />
    </div>
  )
}
