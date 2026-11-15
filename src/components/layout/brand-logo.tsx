import Image from "next/image"

import { cn } from "@/lib/utils"

const artboard = 1500

/** Visible lockup inside the square artboard. The file is 1:1; the name sits in this frame. */
const lockup = { x: 160, y: 540, width: 1180, height: 500 }

/** Mark only, inside logo.svg. */
const mark = { x: 380, y: 400, width: 740, height: 700 }

const sources = {
  onLight: "/logo-text.svg",
  onDark: "/logo-text-on-dark.svg",
  mark: "/logo.svg",
  markOnDark: "/logo-on-dark.svg",
} as const

export function BrandLogo({
  variant,
  className,
  priority = false,
}: {
  variant: keyof typeof sources
  className?: string
  priority?: boolean
}) {
  const frame = variant === "mark" || variant === "markOnDark" ? mark : lockup

  return (
    <span
      className={cn("relative block w-full min-w-0 max-w-full overflow-hidden", className)}
      style={{ aspectRatio: `${frame.width} / ${frame.height}` }}
    >
      <Image
        src={sources[variant]}
        alt="Cargofit"
        width={artboard}
        height={artboard}
        unoptimized
        priority={priority}
        className="absolute max-w-none"
        style={{
          width: `${(artboard / frame.width) * 100}%`,
          height: "auto",
          left: `${(-frame.x / frame.width) * 100}%`,
          top: `${(-frame.y / frame.height) * 100}%`,
        }}
      />
    </span>
  )
}
