"use client"

import { useLayoutEffect, useState } from "react"

import { en } from "@/lib/i18n/en"
import { cn } from "@/lib/utils"

const CARRIER = 30
const FINAL_FIT = 42
const GROW_MS = 3000
const HOLD_MS = 2500
const FADE_MS = 1500

function withPercent(template: string, percent: number) {
  return template.replace("{percent}", String(percent))
}

function easeOutCubic(progress: number) {
  return 1 - (1 - progress) ** 3
}

function nextFitTarget() {
  return 35 + Math.floor(Math.random() * 16)
}

export function LoginCapacityBar({ className }: { className?: string }) {
  const [fit, setFit] = useState(0)
  const [opacity, setOpacity] = useState(1)

  useLayoutEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    let raf = 0
    let phase: "grow" | "hold" | "fade" = "grow"
    let phaseStart = performance.now()
    let target = nextFitTarget()
    let hiddenAt = 0

    const showFinal = () => {
      setFit(FINAL_FIT)
      setOpacity(1)
    }

    const stop = () => {
      cancelAnimationFrame(raf)
      raf = 0
    }

    const tick = (now: number) => {
      if (media.matches) {
        showFinal()
        return
      }
      if (document.visibilityState === "hidden") return
      const elapsed = now - phaseStart

      if (phase === "grow") {
        const progress = Math.min(1, elapsed / GROW_MS)
        setFit(target * easeOutCubic(progress))
        setOpacity(1)
        if (progress >= 1) {
          phase = "hold"
          phaseStart = now
        }
      } else if (phase === "hold") {
        if (elapsed >= HOLD_MS) {
          phase = "fade"
          phaseStart = now
        }
      } else {
        const progress = Math.min(1, elapsed / FADE_MS)
        setOpacity(1 - progress)
        if (progress >= 1) {
          target = nextFitTarget()
          phase = "grow"
          phaseStart = now
          setFit(0)
          setOpacity(1)
        }
      }

      raf = requestAnimationFrame(tick)
    }

    const start = () => {
      stop()
      if (media.matches) {
        showFinal()
        return
      }
      if (document.visibilityState === "hidden") return
      raf = requestAnimationFrame(tick)
    }

    const onVisibility = () => {
      if (media.matches) return
      if (document.visibilityState === "hidden") {
        stop()
        hiddenAt = performance.now()
        return
      }
      if (hiddenAt) {
        phaseStart += performance.now() - hiddenAt
        hiddenAt = 0
      }
      start()
    }

    const onMotion = () => {
      if (media.matches) {
        stop()
        showFinal()
        return
      }
      phase = "grow"
      phaseStart = performance.now()
      target = nextFitTarget()
      setFit(0)
      setOpacity(1)
      start()
    }

    if (media.matches) showFinal()
    else start()

    document.addEventListener("visibilitychange", onVisibility)
    media.addEventListener("change", onMotion)
    return () => {
      stop()
      document.removeEventListener("visibilitychange", onVisibility)
      media.removeEventListener("change", onMotion)
    }
  }, [])

  const fitShown = Math.round(fit)
  const emptyShown = 70 - fitShown
  const fullShown = CARRIER + fitShown

  return (
    <div className={cn("flex w-full max-w-[420px] flex-col items-center gap-3", className)}>
      <div aria-hidden="true" className="flex w-full flex-col items-center gap-3" style={{ opacity }}>
        <p className="text-4xl font-semibold tracking-tight text-foreground tabular-nums">
          {withPercent(en.login.full, fullShown)}
        </p>
        <div className="flex h-5 w-full overflow-hidden rounded-full bg-muted ring-1 ring-foreground/10">
          <div className="h-full bg-foreground" style={{ width: `${CARRIER}%` }} />
          <div
            className="h-full bg-accent shadow-[inset_0_0_0_1px_var(--foreground)]"
            style={{ width: `${fit}%` }}
          />
        </div>
        <ul className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-foreground/90">
          <li className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-foreground" />
            {withPercent(en.login.carrierLoad, CARRIER)}
          </li>
          <li className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-accent shadow-[inset_0_0_0_1px_var(--foreground)]" />
            {withPercent(en.login.filledByCargofit, fitShown)}
          </li>
          <li className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-muted ring-1 ring-foreground/25" />
            {withPercent(en.login.emptySpace, emptyShown)}
          </li>
        </ul>
      </div>
    </div>
  )
}
