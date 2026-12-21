'use client'

import React, { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'

import './glass-tab-bar.css'
import { GlassLayer, type GlassOptics } from './glass-layer'
import { GlassLens } from './glass-lens'
import { GlassThinkingOrbs, type ThinkingOrbState } from './glass-thinking-orbs'

export interface GlassTabBarItem {
  value: string
  label: string
  icon?: ReactNode
  badge?: number | string
  disabled?: boolean
}

export type GlassTabBarMode = 'both' | 'icon' | 'text'
export type GlassTabBarSize = 'sm' | 'md' | 'lg'

export interface GlassTabBarProps {
  items: readonly GlassTabBarItem[]
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (value: string) => void
  label?: string
  /** Bar density preset (`'sm'` 52px, `'md'` 64px, `'lg'` 74px). */
  size?: GlassTabBarSize
  /** By default, `'both'` collapses to `'icon'`. Missing icons fall back to labels. */
  mode?: GlassTabBarMode | { expanded?: GlassTabBarMode; collapsed?: GlassTabBarMode }
  inline?: boolean
  collapseOnScroll?: boolean
  scrollTarget?: HTMLElement | null
  searchLabel?: string
  searchActive?: boolean
  searchIcon?: ReactNode
  searchOrbColor?: string
  searchOrbState?: ThinkingOrbState
  onSearch?: () => void
  /** Override active tab & lens tint color (sets `--bar-active`). */
  activeColor?: string
  /** Override resting active pill background (sets `--bar-highlight`). */
  highlightColor?: string
  tint?: number
  blur?: number
  live?: boolean
  className?: string
  style?: CSSProperties
}

const BAR_OPTICS: GlassOptics = {
  bendMode: 'radial',
  borderColor: '#000000',
  borderAlpha: 0,
  borderWidth: 0.95,
  outlineColor: '#000000',
  outlineAlpha: 0,
  outlineWidth: 0.1,
  frostMix: 1,
  frostEdge: 1,
  saturation: 1.5,
  refraction: 1,
  bendDepth: 0.7,
  bendCurve: 12,
  dispersion: 0,
  mirror: 0,
  caustic: 0,
  magnify: 0,
  light: 0,
  cursorLight: false,
  shadow: 0,
}

const LIGHT_TINT = 0.85
const DARK_TINT = 0.62
const DEFAULT_BLUR = 4
const BAR_SHADOW = '0 14px 32px rgba(0, 0, 0, 0.14), 0 22px 48px rgba(0, 0, 0, 0.1)'

export function GlassTabBar({
  items,
  value: controlledValue,
  defaultValue,
  onValueChange,
  label = 'Navigation',
  size = 'md',
  mode = 'both',
  inline = false,
  collapseOnScroll = true,
  scrollTarget = null,
  searchLabel,
  searchActive = false,
  searchIcon,
  searchOrbColor,
  searchOrbState = 'lens',
  onSearch,
  activeColor,
  highlightColor,
  tint,
  blur = DEFAULT_BLUR,
  live,
  className = '',
  style,
}: GlassTabBarProps) {
  const isControlled = controlledValue !== undefined
  const [uncontrolledValue, setUncontrolledValue] = useState<string | null>(() => {
    if (defaultValue !== undefined) return defaultValue
    return items.find((item) => !item.disabled)?.value ?? null
  })
  const currentValue = isControlled ? controlledValue : uncontrolledValue

  const barRef = useRef<HTMLElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const [pointerFocus, setPointerFocus] = useState(false)
  const [compact, setCompact] = useState(false)
  const [width, setWidth] = useState(0)

  const hasIcons = useMemo(() => items.some((item) => item.icon !== undefined && item.icon !== null), [items])
  const expandedMode: GlassTabBarMode = typeof mode === 'string' ? mode : (mode.expanded ?? 'both')
  const displayMode: GlassTabBarMode = !compact
    ? expandedMode
    : typeof mode === 'object' && mode.collapsed
      ? mode.collapsed
      : expandedMode === 'text'
        ? 'text'
        : 'icon'

  const narrow = !!searchLabel && width > 0 && width < 320
  const joined = useMemo(() => {
    if (!searchLabel) return false
    if (compact) return true
    const perTab = size === 'sm' ? 38 : size === 'lg' ? 50 : 44
    const splitWidth = narrow || expandedMode !== 'both' ? 70 : 80
    return width > 0 && width < splitWidth + 8 + items.length * perTab
  }, [searchLabel, compact, narrow, expandedMode, width, items.length, size])

  const orbSize =
    size === 'sm'
      ? narrow ? 22 : 26
      : size === 'lg'
        ? narrow ? 34 : 40
        : narrow ? 28 : 34

  // Refresh GlassLayer only when bar geometry changes (tab selection is animated by GlassLens alone).
  useEffect(() => {
    barRef.current?.dispatchEvent(new Event('glass-measure'))
  }, [items.length, joined, displayMode, size])

  useEffect(() => {
    const host = barRef.current
    if (!host) {
      setWidth(0)
      return
    }
    let timer = 0
    const remeasure = () => {
      if (timer) return
      timer = window.setTimeout(() => {
        timer = 0
        barRef.current?.dispatchEvent(new Event('glass-measure'))
      }, 100)
    }
    const observer = new ResizeObserver(([entry]) => {
      if (searchLabel) setWidth(entry.contentRect.width)
      remeasure()
    })
    observer.observe(host)
    window.addEventListener('resize', remeasure, { passive: true })
    window.visualViewport?.addEventListener('resize', remeasure, { passive: true })
    return () => {
      clearTimeout(timer)
      observer.disconnect()
      window.removeEventListener('resize', remeasure)
      window.visualViewport?.removeEventListener('resize', remeasure)
      if (!searchLabel) setWidth(0)
    }
  }, [searchLabel])

  useEffect(() => {
    if (!scrollTarget || scrollTarget.contains(barRef.current)) return
    let timer = 0
    const observer = new MutationObserver(() => {
      if (timer) return
      timer = window.setTimeout(() => {
        timer = 0
        barRef.current?.dispatchEvent(new Event('glass-measure'))
      }, 250)
    })
    observer.observe(scrollTarget, { childList: true, subtree: true, characterData: true })
    return () => {
      clearTimeout(timer)
      observer.disconnect()
    }
  }, [scrollTarget])

  useEffect(() => {
    setCompact(false)
    if (!collapseOnScroll || (inline && !scrollTarget)) return
    const source: Window | HTMLElement = scrollTarget ?? window
    const offset = () => Math.max(0, scrollTarget ? scrollTarget.scrollTop : window.scrollY)
    let anchor = offset()
    const onScroll = () => {
      const y = offset()
      setCompact((prev) => {
        const next = y <= 4 || y <= anchor - 12 ? false : y >= anchor + 24 ? true : prev
        anchor = next ? Math.max(anchor, y) : Math.min(anchor, y)
        return next
      })
    }
    source.addEventListener('scroll', onScroll, { passive: true })
    return () => source.removeEventListener('scroll', onScroll)
  }, [scrollTarget, inline, collapseOnScroll])

  const select = (item: GlassTabBarItem) => {
    if (item.disabled) return
    if (!isControlled) setUncontrolledValue(item.value)
    if (item.value !== currentValue || searchActive) onValueChange?.(item.value)
  }

  const navigate = (event: ReactKeyboardEvent<HTMLElement>) => {
    setPointerFocus(false)
    const root = barRef.current
    if (!root || event.altKey || event.ctrlKey || event.metaKey) return
    const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-glass-option]:enabled'))
    const idx = buttons.indexOf(event.target as HTMLButtonElement)
    if (idx < 0) return
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? buttons.length - 1
          : event.key === 'ArrowRight'
            ? (idx + 1) % buttons.length
            : event.key === 'ArrowLeft'
              ? (idx + buttons.length - 1) % buttons.length
              : -1
    if (next < 0) return
    event.preventDefault()
    buttons[next].focus({ preventScroll: true })
  }

  const droplet = !searchLabel ? 'none' : joined ? 'merged' : 'apart'
  const effectiveMode: GlassTabBarMode = hasIcons ? displayMode : 'text'
  const lensValue = searchActive && searchLabel ? '__glass_tab_search__' : currentValue
  const optics = useMemo<GlassOptics>(
    () => ({
      ...BAR_OPTICS,
      dark: {
        tintColor: '#282828',
        tint: tint ?? DARK_TINT,
        borderColor: '#ffffff',
        borderAlpha: 0.45,
        outlineColor: '#000000',
        outlineAlpha: 0.17,
      },
    }),
    [tint],
  )

  return (
    <nav
      ref={barRef}
      role="tablist"
      className={`glass-tab-bar${className ? ` ${className}` : ''}`}
      data-glass-host=""
      aria-label={label}
      data-mode={effectiveMode}
      data-size={size}
      data-inline={inline || undefined}
      data-compact={compact || undefined}
      data-narrow={narrow || undefined}
      data-split={(!!searchLabel && !joined) || undefined}
      onKeyDown={navigate}
      onBlur={() => setPointerFocus(false)}
      onPointerDown={() => setPointerFocus(true)}
      style={
        {
          '--bar-count': items.length,
          '--bar-tint': tint ?? LIGHT_TINT,
          '--bar-tint-dark': tint ?? DARK_TINT,
          '--bar-blur': `${Math.max(0, blur)}px`,
          '--bar-shadow': BAR_SHADOW,
          ...(activeColor ? { '--bar-active': activeColor } : null),
          ...(highlightColor ? { '--bar-highlight': highlightColor } : null),
          ...style,
        } as CSSProperties
      }
    >
      <GlassLayer
        material="clear"
        swell={false}
        pull={false}
        optics={optics}
        tint={tint ?? LIGHT_TINT}
        blur={blur}
        live={live}
        droplet={droplet}
      />
      <GlassLens value={lensValue} orientation="horizontal" />
      <div
        ref={trackRef}
        className="bar-track"
        data-glass-tab-track=""
        data-pointer-focus={pointerFocus || undefined}
      >
        {items.map((item) => {
          const selected = !searchActive && currentValue === item.value
          const showIcon = item.icon !== undefined && item.icon !== null && effectiveMode !== 'text'
          const hasBadge = item.badge !== undefined && item.badge !== null && item.badge !== '' && item.badge !== 0
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              className="bar-item"
              data-glass-option=""
              disabled={item.disabled}
              aria-label={item.label}
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => select(item)}
            >
              {selected && <span className="bar-highlight" data-glass-highlight="" aria-hidden="true" />}
              {showIcon && (
                <span className="bar-icon" aria-hidden="true">
                  {item.icon}
                  {hasBadge && <span className="bar-badge">{item.badge}</span>}
                </span>
              )}
              <span className="bar-label">{item.label}</span>
              {!showIcon && hasBadge && <span className="bar-badge bar-badge-inline">{item.badge}</span>}
            </button>
          )
        })}
      </div>
      {searchLabel && (
        <button
          type="button"
          role="tab"
          className="bar-search"
          data-glass-drop=""
          data-glass-option=""
          aria-label={searchLabel}
          aria-selected={searchActive}
          tabIndex={searchActive ? 0 : -1}
          onClick={onSearch}
        >
          {searchActive && <span className="bar-highlight bar-search-highlight" data-glass-highlight="" aria-hidden="true" />}
          <span className="bar-icon" aria-hidden="true">
            {searchIcon ?? (
              <GlassThinkingOrbs
                decorative
                state={searchActive ? 'searching' : searchOrbState}
                size={orbSize}
                color={searchOrbColor}
                speed={searchActive ? 1.15 : 0.85}
                shimmer={false}
              />
            )}
          </span>
        </button>
      )}
    </nav>
  )
}

export default GlassTabBar
