import { connection } from "next/server"

import { ChangePassword } from "@/components/settings/change-password"
import { PageHeader } from "@/components/shared/page-header"
import { userRole } from "@/lib/constants"
import { en } from "@/lib/i18n/en"
import { isPreviewAllowed, previewEmail } from "@/lib/preview"
import { getAdminUser } from "@/lib/supabase/auth"
import { createClient } from "@/lib/supabase/server"

const empty = "—"

export default async function SettingsPage() {
  await connection()
  const copy = en.pages.settings
  const preview = isPreviewAllowed()
  const profile = preview
    ? { name: previewEmail, email: previewEmail, role: userRole.admin.label }
    : await adminProfile()
  const initial = initialOf(profile.name, profile.email)

  return (
    <>
      <PageHeader title={copy.title} description={copy.description} />
      {preview ? (
        <p className="mb-4 max-w-[40rem] rounded-lg border bg-muted px-3 py-2 text-sm text-muted-foreground">
          {copy.previewNotice}
        </p>
      ) : null}
      <div className="flex w-full max-w-[40rem] flex-col gap-4">
        <section className="rounded-xl bg-card p-4 text-card-foreground shadow-sm ring-1 ring-foreground/10 md:p-5">
          <h2 className="text-base font-medium text-[#102D35]">{copy.accountTitle}</h2>
          <div className="mt-4 flex items-center gap-4">
            <span
              className="flex size-14 shrink-0 items-center justify-center rounded-full bg-[#102D35] text-lg font-semibold text-[#E8F7F5]"
              aria-hidden
            >
              {initial}
            </span>
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold text-[#102D35]">{profile.name}</p>
              <p className="mt-0.5 truncate text-sm text-muted-foreground">{profile.email}</p>
              <span className="mt-2 inline-flex rounded-md bg-[#E8F7F5] px-2 py-0.5 text-xs font-semibold text-[#102D35]">
                {profile.role}
              </span>
            </div>
          </div>
          <dl className="mt-5 border-t border-[#102D35]/10">
            <Detail label={copy.email} value={profile.email} />
            <Detail label={copy.role} value={profile.role} />
          </dl>
          <p className="mt-3 text-sm text-muted-foreground">{copy.readOnly}</p>
        </section>
        <ChangePassword enabled={!preview} />
      </div>
    </>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-[#102D35]/10 py-3">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 truncate text-sm font-medium text-[#102D35]">{value}</dd>
    </div>
  )
}

function initialOf(name: string, email: string) {
  const source = name !== empty && name.trim() ? name : email
  const letter = source.trim().charAt(0).toUpperCase()
  return letter || empty
}

async function adminProfile() {
  const { user } = await getAdminUser()
  const email = user?.email?.trim() || empty
  if (!user) return { name: empty, email, role: empty }

  const supabase = await createClient()
  const { data, error } = await supabase.from("profiles").select("full_name, role").eq("id", user.id).maybeSingle()
  if (error) throw new Error(error.message)
  if (!data || typeof data !== "object") return { name: empty, email, role: empty }

  const row = data as { full_name?: unknown; role?: unknown }
  const name = typeof row.full_name === "string" && row.full_name.trim() ? row.full_name.trim() : empty
  const role =
    typeof row.role === "string" && row.role in userRole
      ? userRole[row.role as keyof typeof userRole].label
      : empty

  return { name, email, role }
}
