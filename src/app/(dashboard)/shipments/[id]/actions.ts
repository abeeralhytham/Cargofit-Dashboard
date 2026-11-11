"use server"

import { revalidatePath } from "next/cache"

import { en } from "@/lib/i18n/en"
import { isPreviewAllowed } from "@/lib/preview"
import { createClient } from "@/lib/supabase/server"

const copy = en.pages.shipmentDetails

const knownErrors: Record<string, string> = {
  "Request not found": copy.cancelErrors.notFound,
  "The shipment has already been picked up": copy.cancelErrors.pickedUp,
  "This shipment cannot be cancelled": copy.cancelErrors.cannotCancel,
  "A reason is required": copy.cancelErrors.reasonRequired,
  "Not allowed": copy.cancelErrors.notAllowed,
}

export type CancelShipmentResult = { ok: true } | { ok: false; message: string }

function friendlyError(message: string) {
  for (const [raw, text] of Object.entries(knownErrors)) {
    if (message.includes(raw)) return text
  }
  return message
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
}

export async function cancelShipment(requestId: string, reason: string): Promise<CancelShipmentResult> {
  const trimmed = reason.trim()
  if (!trimmed) return { ok: false, message: copy.cancelErrors.reasonRequired }
  if (isPreviewAllowed()) return { ok: false, message: copy.cancelPreview }
  if (!isUuid(requestId)) return { ok: false, message: copy.cancelErrors.notFound }

  try {
    const supabase = await createClient()
    const { error } = await supabase.rpc("cancel_request", {
      p_request: requestId,
      p_reason: trimmed,
    })
    if (error) return { ok: false, message: friendlyError(error.message) }
  } catch (error) {
    const message = error instanceof Error ? error.message : copy.cancelErrors.cannotCancel
    return { ok: false, message: friendlyError(message) }
  }

  revalidatePath("/shipments")
  revalidatePath(`/shipments/${requestId}`)
  return { ok: true }
}
