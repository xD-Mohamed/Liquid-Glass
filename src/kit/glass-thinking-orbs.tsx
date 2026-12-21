'use client'

import React, { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'

import './glass-thinking-orbs.css'
import { GlassLayer } from './glass-layer'
import { createOrbRenderer, scheduleOrb, type ThinkingOrbState } from './thinking-orbs'

export type { ThinkingOrbState }

export interface GlassThinkingOrbsProps {
  state?: ThinkingOrbState
  size?: number
  color?: string
  speed?: number
  label?: string
  tint?: number
  live?: boolean
  shimmer?: boolean
  paused?: boolean
  /** Omit live-region semantics and mark aria-hidden when nested inside a labeled button or tab. */
  decorative?: boolean
  className?: string
  style?: CSSProperties
}

export function GlassThinkingOrbs({
  state = 'thinking',
  size: rawSize = 40,
  color,
  speed = 1,
  label,
  tint,
  live,
  shimmer = true,
  paused = false,
  decorative = false,
  className = '',
  style,
}: GlassThinkingOrbsProps) {
  const size = Math.max(12, Math.min(256, rawSize))
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const textRef = useRef<HTMLSpanElement>(null)
  const [visible, setVisible] = useState(true)

  const propsRef = useRef({ state, size, color, speed, shimmer, paused, visible: true })
  propsRef.current = { state, size, color, speed, shimmer, paused, visible }

  const drawRef = useRef<ReturnType<typeof createOrbRenderer> | undefined>(undefined)
  const motionRef = useRef<MediaQueryList | undefined>(undefined)
  const timeRef = useRef(0)
  const lastRef = useRef(0)
  const sweepingRef = useRef(false)
  const refreshRef = useRef<() => void>(() => {})

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    let lastInk = ''
    let lastColorCheck = 0
    const syncColor = (forceDraw: boolean) => {
      const next = getComputedStyle(canvas).color
      if (next === lastInk) return false
      lastInk = next
      ctx.fillStyle = ctx.strokeStyle = next
      if (forceDraw && drawRef.current) {
        const p = propsRef.current
        const still = p.paused || p.speed <= 0 || !!motionRef.current?.matches
        drawRef.current(p.state, timeRef.current, 0, still)
      }
      return true
    }

    const tick: FrameRequestCallback = (now) => {
      const p = propsRef.current
      if (now - lastColorCheck >= 120) {
        lastColorCheck = now
        syncColor(false)
      }
      const delta = Math.max(0, Math.min(0.08, (now - lastRef.current) / 1000))
      lastRef.current = now
      timeRef.current += delta * p.speed
      drawRef.current?.(p.state, timeRef.current, delta, false)
      // Sync the highlight to particle paints, including the rest at the end of each sweep.
      const text = textRef.current
      if (p.shimmer && text) {
        const progress = Math.min(1, (timeRef.current % 2.2) / (2.2 * 0.78))
        if (progress < 1 || sweepingRef.current) {
          text.style.backgroundPositionX = (100 * (1 - progress)).toFixed(2) + '%'
        }
        sweepingRef.current = progress < 1
      }
    }

    const refresh = () => {
      const p = propsRef.current
      const still = p.paused || p.speed <= 0 || !!motionRef.current?.matches
      const shown = p.visible && !document.hidden && !!drawRef.current
      scheduleOrb(tick, shown && !still)
      if (!shown) return
      const changed = syncColor(false)
      lastColorCheck = lastRef.current = performance.now()
      // Redraw immediately when paused/still or when the computed ink color changed (e.g. leaving Search).
      if (still || changed) drawRef.current?.(p.state, timeRef.current, 0, still)
    }

    refreshRef.current = refresh

    const theme = new MutationObserver(refresh)
    const observed = new Set<Element>()
    const watch = (el: Element | null | undefined, attributeFilter: string[]) => {
      if (!el || observed.has(el)) return
      observed.add(el)
      theme.observe(el, { attributes: true, attributeFilter })
    }
    watch(document.documentElement, ['class', 'data-theme'])
    watch(canvas.parentElement, ['data-glass-tone', 'class', 'style'])
    watch(canvas.closest('button, [role="tab"]'), ['aria-selected', 'aria-pressed', 'class', 'style'])
    watch(canvas.closest('[data-glass-host]'), ['data-glass-traveling', 'data-glass-moving', 'data-glass-tone', 'class', 'style'])

    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    motionRef.current = motion
    motion?.addEventListener('change', refresh)
    document.addEventListener('visibilitychange', refresh)

    let observer: IntersectionObserver | undefined
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(([entry]) => {
        propsRef.current.visible = entry.isIntersecting
        setVisible(entry.isIntersecting)
        refresh()
      })
      observer.observe(canvas)
    }

    return () => {
      observer?.disconnect()
      theme.disconnect()
      motion?.removeEventListener('change', refresh)
      document.removeEventListener('visibilitychange', refresh)
      scheduleOrb(tick, false)
      refreshRef.current = () => {}
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1))
    canvas.width = canvas.height = Math.round(size * dpr)
    drawRef.current = createOrbRenderer(ctx, size)
    refreshRef.current()
  }, [size])

  useLayoutEffect(() => {
    refreshRef.current()
  }, [state, color, speed, paused, label, shimmer])

  const pillClasses = label
    ? 'glass-native glass-thinking-pill rounded-full border border-black/10 bg-white/60 text-neutral-900 shadow-sm backdrop-blur-md dark:border-white/15 dark:bg-white/10 dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900'
    : ''

  return (
    <span
      className={`glass-thinking-orbs${pillClasses ? ` ${pillClasses}` : ''}${className ? ` ${className}` : ''}`}
      data-glass-host={label ? '' : undefined}
      role={decorative ? undefined : 'status'}
      aria-atomic={decorative ? undefined : 'true'}
      aria-hidden={decorative || undefined}
      style={style}
    >
      {label && <GlassLayer material="clear" tint={tint} live={live} />}
      <canvas
        ref={canvasRef}
        className="glass-thinking-particles"
        aria-hidden="true"
        style={{ width: `${size}px`, height: `${size}px`, color }}
      />
      {label ? (
        <span
          ref={textRef}
          className={shimmer && !paused && speed > 0 && visible ? 'glass-thinking-shimmer' : undefined}
        >
          {label}
        </span>
      ) : !decorative ? (
        <span className="glass-thinking-sr">{state}</span>
      ) : null}
    </span>
  )
}

export default GlassThinkingOrbs
