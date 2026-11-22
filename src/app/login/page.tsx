import { Suspense } from "react"
import { redirect } from "next/navigation"
import { connection } from "next/server"

import { LoginCapacityBar } from "@/app/login/login-capacity-bar"
import { LoginForm } from "@/app/login/login-form"
import { BrandLogo } from "@/components/layout/brand-logo"
import { Button } from "@/components/ui/button"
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
    <div className="flex min-h-svh w-full flex-1 flex-col md:flex-row">
      <section className="flex w-full items-center justify-center bg-background text-foreground md:w-1/2">
        <div className="flex w-full max-w-[480px] flex-col items-center gap-5 px-6 py-8 text-center md:gap-8 md:px-0 md:py-12">
          <BrandLogo variant="onLight" priority className="w-48 md:w-[260px]" />
          <div className="flex w-full flex-col items-center gap-2 md:gap-3">
            <p className="font-brand text-2xl font-semibold tracking-tight text-balance md:text-3xl">
              {en.login.headline}
            </p>
            <p className="text-sm leading-6 text-foreground/80">{en.login.tagline}</p>
          </div>
          <p className="sr-only">{en.login.capacitySummary}</p>
          <LoginCapacityBar />
        </div>
      </section>
      <div className="flex w-full flex-1 items-center justify-center bg-sidebar px-4 py-8 sm:px-6 md:w-1/2">
        <Card className="w-full max-w-[400px]">
          <CardHeader>
            <CardTitle className="text-xl">{en.login.title}</CardTitle>
            <CardDescription>{en.login.description}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {preview ? <p className="text-sm text-muted-foreground">{en.preview.notice}</p> : null}
            <fieldset disabled={preview} className="min-w-0">
              <LoginForm notAdmin={error === "not-admin"} />
            </fieldset>
            {preview ? (
              <form action="/auth/preview" method="post">
                <Button type="submit" variant="outline" className="w-full">
                  {en.preview.enter}
                </Button>
              </form>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function LoginFallback() {
  return (
    <div className="flex min-h-svh flex-1 flex-col md:flex-row">
      <div className="w-full bg-background px-6 py-8 md:w-1/2" />
      <div className="flex w-full flex-1 items-center justify-center bg-sidebar p-6 md:w-1/2">
        <Skeleton className="h-80 w-full max-w-[400px]" />
      </div>
    </div>
  )
}
