export function friendlyError(message: string, known: Record<string, string>) {
  for (const [raw, text] of Object.entries(known)) {
    if (message.includes(raw)) return text
  }
  return message
}

export function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
}
