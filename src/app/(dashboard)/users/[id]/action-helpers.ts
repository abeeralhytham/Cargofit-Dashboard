export type LicenseActionError = "notCarrier" | "notAllowed" | "notFound" | "unavailable" | "failed"

export function mapLicenseError(message: string): LicenseActionError {
  if (message.includes("Only a carrier with a licence number can be verified")) return "notCarrier"
  if (message.includes("User not found")) return "notFound"
  if (message.includes("Not allowed")) return "notAllowed"
  return "failed"
}
