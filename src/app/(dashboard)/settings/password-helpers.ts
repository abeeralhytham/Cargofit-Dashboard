export function isWeakPassword(error: unknown) {
  if (!error || typeof error !== "object") return false
  const value = error as { code?: unknown; name?: unknown }
  return value.code === "weak_password" || value.name === "AuthWeakPasswordError"
}
