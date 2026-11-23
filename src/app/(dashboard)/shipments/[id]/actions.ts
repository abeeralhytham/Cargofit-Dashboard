"use server"

import { revalidatePath } from "next/cache"

import { en } from "@/lib/i18n/en"
import { isPreviewAllowed } from "@/lib/preview"
import { getAdminUser } from "@/lib/supabase/auth"
import { createClient } from "@/lib/supabase/server"

import { friendlyError, isUuid } from "./action-helpers"

const copy = en.pages.shipmentDetails

const cancelKnownErrors: Record<string, string> = {
  "Request not found": copy.cancelErrors.notFound,
  "The shipment has already been picked up": copy.cancelErrors.pickedUp,
  "This shipment cannot be cancelled": copy.cancelErrors.cannotCancel,
  "A reason is required": copy.cancelErrors.reasonRequired,
  "Not allowed": copy.cancelErrors.notAllowed,
}

const removeCarrierKnownErrors: Record<string, string> = {
  "Request not found": copy.removeCarrierErrors.notFound,
  "Only a confirmed shipment can have its carrier removed": copy.removeCarrierErrors.notConfirmed,
  "A reason is required": copy.removeCarrierErrors.reasonRequired,
  "Not allowed": copy.removeCarrierErrors.notAllowed,
}

const advanceStatusKnownErrors: Record<string, string> = {
  "Shipment not found": copy.updateStatusErrors.notFound,
  "Status already updated": copy.updateStatusErrors.alreadyUpdated,
  "No further status change is allowed": copy.updateStatusErrors.noFurther,
  "A note is required": copy.updateStatusErrors.noteRequired,
  "Not allowed": copy.updateStatusErrors.notAllowed,
}

export type CancelShipmentResult = { ok: true } | { ok: false; message: string }
export type RemoveCarrierResult = { ok: true } | { ok: false; message: string }
export type AdvanceStatusResult =
  | { ok: true }
  | { ok: false; message: string; stale?: boolean }

type AdvanceableStatus = "confirmed" | "picked_up" | "in_transit"

async function isSignedInAdmin() {
  const { isAdmin } = await getAdminUser()
  return isAdmin
}

export async function cancelShipment(requestId: string, reason: string): Promise<CancelShipmentResult> {
  const trimmed = reason.trim()
  if (!trimmed) return { ok: false, message: copy.cancelErrors.reasonRequired }
  if (isPreviewAllowed()) return { ok: false, message: copy.cancelPreview }
  if (!isUuid(requestId)) return { ok: false, message: copy.cancelErrors.notFound }
  if (!(await isSignedInAdmin())) return { ok: false, message: copy.cancelErrors.notAllowed }

  try {
    const supabase = await createClient()
    const { error } = await supabase.rpc("cancel_request", {
      p_request: requestId,
      p_reason: trimmed,
    })
    if (error) return { ok: false, message: friendlyError(error.message, cancelKnownErrors) }
  } catch (error) {
    const message = error instanceof Error ? error.message : copy.cancelErrors.cannotCancel
    return { ok: false, message: friendlyError(message, cancelKnownErrors) }
  }

  revalidatePath("/shipments")
  revalidatePath(`/shipments/${requestId}`)
  return { ok: true }
}

export async function removeCarrier(requestId: string, reason: string): Promise<RemoveCarrierResult> {
  const trimmed = reason.trim()
  if (!trimmed) return { ok: false, message: copy.removeCarrierErrors.reasonRequired }
  if (isPreviewAllowed()) return { ok: false, message: copy.removeCarrierPreview }
  if (!isUuid(requestId)) return { ok: false, message: copy.removeCarrierErrors.notFound }
  if (!(await isSignedInAdmin())) return { ok: false, message: copy.removeCarrierErrors.notAllowed }

  try {
    const supabase = await createClient()
    const { error } = await supabase.rpc("admin_remove_carrier", {
      p_request: requestId,
      p_reason: trimmed,
    })
    if (error) return { ok: false, message: friendlyError(error.message, removeCarrierKnownErrors) }
  } catch (error) {
    const message = error instanceof Error ? error.message : copy.removeCarrierErrors.notConfirmed
    return { ok: false, message: friendlyError(message, removeCarrierKnownErrors) }
  }

  revalidatePath("/shipments")
  revalidatePath(`/shipments/${requestId}`)
  return { ok: true }
}

export async function advanceShipmentStatus(
  requestId: string,
  expectedStatus: AdvanceableStatus,
  note: string,
): Promise<AdvanceStatusResult> {
  const trimmed = note.trim()
  if (!trimmed) return { ok: false, message: copy.updateStatusErrors.noteRequired }
  if (isPreviewAllowed()) return { ok: false, message: copy.updateStatusPreview }
  if (!isUuid(requestId)) return { ok: false, message: copy.updateStatusErrors.notFound }
  if (!(await isSignedInAdmin())) return { ok: false, message: copy.updateStatusErrors.notAllowed }

  try {
    const supabase = await createClient()
    const { error } = await supabase.rpc("admin_advance_status", {
      p_request: requestId,
      p_expected: expectedStatus,
      p_note: trimmed,
    })
    if (error) {
      const stale = error.message.includes("Status already updated")
      if (stale) {
        revalidatePath("/shipments")
        revalidatePath(`/shipments/${requestId}`)
      }
      return {
        ok: false,
        message: stale
          ? copy.updateStatusAlreadyUpdated
          : friendlyError(error.message, advanceStatusKnownErrors),
        stale: stale || undefined,
      }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : copy.updateStatusErrors.noFurther
    const stale = message.includes("Status already updated")
    if (stale) {
      revalidatePath("/shipments")
      revalidatePath(`/shipments/${requestId}`)
    }
    return {
      ok: false,
      message: stale
        ? copy.updateStatusAlreadyUpdated
        : friendlyError(message, advanceStatusKnownErrors),
      stale: stale || undefined,
    }
  }

  revalidatePath("/shipments")
  revalidatePath(`/shipments/${requestId}`)
  return { ok: true }
}
