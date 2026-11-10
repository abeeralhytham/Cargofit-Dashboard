/** Ice, lime, and petrol. Text stays petrol on the light chips and ice on petrol. */
export function eventTone(kind: "shipment" | "departure" | "arrival") {
  if (kind === "departure") return "bg-[#D8FA57] text-[#102D35]"
  if (kind === "arrival") return "bg-[#102D35] text-[#E8F7F5]"
  return "bg-[#E8F7F5] text-[#102D35] ring-1 ring-[#102D35]/20"
}
