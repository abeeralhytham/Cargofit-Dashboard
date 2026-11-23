import { formatVolume } from "@/lib/format"

/** formatVolume ends in m³. The brand font has no superscript 3, so draw the 3 as a superscript. */
export function VolumeText({ value }: { value: number | string | null | undefined }) {
  const text = formatVolume(value)
  const mark = "\u00B3"
  const at = text.lastIndexOf(mark)
  if (at === -1) return text
  return (
    <>
      {text.slice(0, at)}
      <sup>3</sup>
    </>
  )
}
