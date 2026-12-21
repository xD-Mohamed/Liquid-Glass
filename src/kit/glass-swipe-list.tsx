'use client'

import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type FocusEvent as ReactFocusEvent, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'

import './glass-swipe-list.css'
import { GlassButton } from './glass-button'
import { GlassCard } from './glass-card'
import { followGlass } from './glass-layer'
import type {
  GlassSwipeListAction,
  GlassSwipeListExitAnimation,
  GlassSwipeListId,
  GlassSwipeListItem,
  GlassSwipeListProps as GlassSwipeListBaseProps,
} from './swipe-list'
import { dismissRow } from './swipe-list-motion'

export type {
  GlassSwipeListAction,
  GlassSwipeListExitAnimation,
  GlassSwipeListId,
  GlassSwipeListItem,
}

export interface GlassSwipeListProps extends GlassSwipeListBaseProps {
  openItem?: GlassSwipeListId | null
  defaultOpenItem?: GlassSwipeListId | null
  onOpenItemChange?: (id: GlassSwipeListId | null) => void
  onAction?: (action: GlassSwipeListAction, item: GlassSwipeListItem) => void
  renderLeading?: (item: GlassSwipeListItem) => ReactNode
  renderTrailing?: (item: GlassSwipeListItem) => ReactNode
  /** Optional bounded scroll height for long lists (e.g. `420` or `'60vh'`). */
  maxHeight?: number | string
  className?: string
  style?: CSSProperties
}

const MOUSE_THRESHOLD = 4
const TOUCH_THRESHOLD = 8
const REVERSE_THRESHOLD = 16
const ACTION_WIDTH = 84
const ACTION_GAP = 8

const px = (value: number | string) => (typeof value === 'number' ? `${value}px` : value)
const materialOf = (action: GlassSwipeListAction) => action.material ?? (action.color ? 'tinted' : 'clear')

interface Gesture {
  listeners: AbortController
  pointer: number
  pointerType: string
  x: number
  y: number
  reveal: number
  start: number
  extreme: number
  targetOpen?: boolean
}

interface RowProps {
  item: GlassSwipeListItem
  actions: readonly GlassSwipeListAction[]
  open: boolean
  leaving: boolean
  exitAnimation: GlassSwipeListExitAnimation
  radius: number | string
  actionRadius: number | string
  openLabel: string
  closeLabel: string
  tint?: number
  blur?: number
  live?: boolean
  leading?: ReactNode
  trailing?: ReactNode
  onOpenChange: (open: boolean) => void
  onAction: (action: GlassSwipeListAction) => void
  onLeaveDone: (id: GlassSwipeListId) => void
}

function GlassSwipeListRow({
  item,
  actions,
  open,
  leaving,
  exitAnimation,
  radius,
  actionRadius,
  openLabel,
  closeLabel,
  tint,
  blur,
  live,
  leading,
  trailing,
  onOpenChange,
  onAction,
  onLeaveDone,
}: RowProps) {
  const actionsId = useId()
  const rowRef = useRef<HTMLLIElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const laneRef = useRef<HTMLDivElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const gestureRef = useRef<Gesture | undefined>(undefined)
  const leavingStartedRef = useRef(false)
  const [activated, setActivated] = useState(open)

  const liveRef = useRef(live)
  liveRef.current = live
  const openRef = useRef(open)
  openRef.current = open
  const onOpenChangeRef = useRef(onOpenChange)
  onOpenChangeRef.current = onOpenChange
  const onLeaveDoneRef = useRef(onLeaveDone)
  onLeaveDoneRef.current = onLeaveDone

  const actionStyle = (action: GlassSwipeListAction): CSSProperties => {
    const clear = materialOf(action) === 'clear'
    return {
      borderRadius: px(action.radius ?? actionRadius),
      '--glass-tint': clear ? action.color : undefined,
      '--glass-swipe-action-tint': clear ? `${Math.min(1, Math.max(0, action.tint ?? 0.6)) * 100}%` : undefined,
      backgroundColor: clear ? undefined : action.color,
      color: !clear && action.color ? '#fff' : undefined,
    } as CSSProperties
  }

  const endGesture = useCallback(() => {
    gestureRef.current?.listeners.abort()
    gestureRef.current = undefined
    const element = trackRef.current
    if (!element?.hasAttribute('data-dragging')) return
    delete element.dataset.dragging
    element.style.removeProperty('transform')
    if (!liveRef.current) followGlass(element)
  }, [])

  const swipeOffset = useCallback(
    (drag: Gesture, event: PointerEvent) => {
      const dx = event.clientX - drag.x
      const offset = Math.max(0, Math.min(drag.reveal, drag.start - dx))
      if (drag.targetOpen === undefined) {
        const dy = event.clientY - drag.y
        if (Math.abs(dx) <= Math.abs(dy)) {
          if (Math.abs(dy) >= TOUCH_THRESHOLD && drag.pointerType !== 'mouse') endGesture()
          return
        }
        if (Math.abs(dx) < (drag.pointerType === 'mouse' ? MOUSE_THRESHOLD : TOUCH_THRESHOLD)) return
        drag.targetOpen = dx < 0
      }

      // Follow the last deliberate direction. Ignore small jitters as the finger lifts.
      const delta = offset - drag.extreme
      const threshold = drag.pointerType === 'mouse' && drag.extreme === drag.start ? MOUSE_THRESHOLD : REVERSE_THRESHOLD
      if (Math.abs(delta) >= threshold) drag.targetOpen = delta > 0
      drag.extreme = drag.targetOpen ? Math.max(drag.extreme, offset) : Math.min(drag.extreme, offset)
      return offset
    },
    [endGesture],
  )

  const move = useCallback(
    (event: PointerEvent) => {
      const drag = gestureRef.current
      const element = trackRef.current
      if (!drag || !element || drag.pointer !== event.pointerId) return
      // Chrome may report a final move with buttons=0 before delivering pointerup.
      if (drag.pointerType === 'mouse' && !(event.buttons & 1)) return
      const starting = drag.targetOpen === undefined
      const offset = swipeOffset(drag, event)
      if (offset === undefined) return
      if (starting) {
        setActivated(true)
        element.dataset.dragging = ''
        if (!element.hasPointerCapture(event.pointerId)) element.setPointerCapture(event.pointerId)
      }
      element.style.transform = `translateX(${-offset}px)`
      if (!liveRef.current) followGlass(element)
    },
    [swipeOffset],
  )

  const finish = useCallback(
    (event: PointerEvent) => {
      const drag = gestureRef.current
      if (!drag || drag.pointer !== event.pointerId) return
      if (event.type === 'lostpointercapture' && drag.pointerType === 'mouse') return
      // A very quick flick may only deliver its displacement on pointerup. Once dragging,
      // keep the direction from the last move instead of interpreting release drift as a turn.
      if (event.type === 'pointerup' && drag.targetOpen === undefined) swipeOffset(drag, event)
      endGesture()
      if (event.type === 'pointerup' && drag.targetOpen !== undefined) onOpenChangeRef.current(drag.targetOpen)
    },
    [endGesture, swipeOffset],
  )

  const begin = (event: ReactPointerEvent<HTMLDivElement>) => {
    const element = trackRef.current
    const lane = laneRef.current
    if (leaving || gestureRef.current || !event.isPrimary || event.button !== 0 || !lane || !element) return
    const control = event.target instanceof Element && event.target.closest('button, a, input, textarea, select, [contenteditable]')
    if (control && control !== toggleRef.current) return
    const reveal = lane.getBoundingClientRect().width + ACTION_GAP
    if (reveal <= ACTION_GAP) return
    // Starting a text selection can steal pointer capture before the first horizontal move.
    if (event.pointerType === 'mouse' && !control) {
      event.preventDefault()
      element.setPointerCapture(event.pointerId)
    }
    // Continue from the visible position even if the finger catches a row while it settles.
    const transform = getComputedStyle(element).transform
    const offset = transform === 'none' ? 0 : -new DOMMatrixReadOnly(transform).m41
    const start = Math.max(0, Math.min(reveal, offset))
    const listeners = new AbortController()
    gestureRef.current = {
      listeners,
      pointer: event.pointerId,
      pointerType: event.pointerType,
      x: event.clientX,
      y: event.clientY,
      reveal,
      start,
      extreme: start,
    }

    // Desktop Chrome can release capture before pointerup. Keep following the mouse
    // across the window until the button is actually released, even outside the row.
    const options: AddEventListenerOptions = { signal: listeners.signal, capture: true }
    const target: GlobalEventHandlers = event.pointerType === 'mouse' ? window : element
    target.addEventListener('pointermove', move as EventListener, options)
    target.addEventListener('pointerup', finish as EventListener, options)
    target.addEventListener('pointercancel', finish as EventListener, options)
    window.addEventListener('blur', endGesture, { signal: listeners.signal })
  }

  const leave = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = gestureRef.current
    if (drag?.pointer === event.pointerId && drag.pointerType !== 'mouse' && drag.targetOpen === undefined) endGesture()
  }

  const handleLostPointerCapture = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) finish(event.nativeEvent)
  }

  // Non-passive touchmove so horizontal swipes cancel browser panning on iOS/Android.
  useEffect(() => {
    const element = trackRef.current
    if (!element) return
    const keepHorizontalGesture = (event: TouchEvent) => {
      const drag = gestureRef.current
      if (drag?.pointerType !== 'touch' || !event.cancelable || event.touches.length !== 1) return
      const touch = event.touches[0]
      const dx = Math.abs(touch.clientX - drag.x)
      const dy = Math.abs(touch.clientY - drag.y)
      // Pointer capture keeps events on the row. Cancel the browser's pan separately
      // once a horizontal swipe wins, regardless of the finger's later direction.
      if (drag.targetOpen !== undefined || (dx >= TOUCH_THRESHOLD && dx > dy)) event.preventDefault()
    }
    element.addEventListener('touchmove', keepHorizontalGesture, { passive: false })
    return () => element.removeEventListener('touchmove', keepHorizontalGesture)
  }, [])

  // Sync `inert` on the action lane for React 17/18/19 compatibility.
  useLayoutEffect(() => {
    if (laneRef.current) laneRef.current.inert = !open
  }, [open, actions.length])

  useEffect(() => {
    if (open) setActivated(true)
    if (!live && trackRef.current) followGlass(trackRef.current)
  }, [open, live])

  useEffect(() => {
    const track = trackRef.current
    return () => {
      gestureRef.current?.listeners.abort()
      gestureRef.current = undefined
      // Mark leaving so snapshots skip the glass during exit.
      track?.setAttribute('data-glass-leaving', '')
    }
  }, [])

  useLayoutEffect(() => {
    if (!leaving) {
      leavingStartedRef.current = false
      return
    }
    const row = rowRef.current
    if (!row || leavingStartedRef.current) return
    leavingStartedRef.current = true
    endGesture()
    trackRef.current?.setAttribute('data-glass-leaving', '')
    dismissRow(
      row,
      () => {
        onLeaveDoneRef.current(item.id)
      },
      exitAnimation,
    )
  }, [leaving, exitAnimation, item.id, endGesture])

  const close = (event: ReactKeyboardEvent<HTMLLIElement>) => {
    if (event.key !== 'Escape' || !openRef.current) return
    event.stopPropagation()
    toggleRef.current?.focus({ preventScroll: true })
    onOpenChange(false)
  }

  const revealAction = (event: ReactFocusEvent<HTMLDivElement>) => {
    const action = event.target
    const bar = laneRef.current
    if (!(action instanceof HTMLElement) || !action.matches(':focus-visible') || !bar || bar.scrollWidth <= bar.clientWidth) return
    // A modal focus trap can move focus without scrolling the action into view.
    action.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }

  const select = (action: GlassSwipeListAction) => {
    if (laneRef.current?.contains(document.activeElement)) toggleRef.current?.focus({ preventScroll: true })
    onAction(action)
  }

  return (
    <li
      ref={rowRef}
      className="glass-swipe-row"
      data-open={open || undefined}
      style={{ '--glass-swipe-actions-width': `${actions.length * (ACTION_WIDTH + ACTION_GAP)}px` } as CSSProperties}
      onKeyDown={close}
    >
      <div className="glass-swipe-window">
        <div
          ref={trackRef}
          className="glass-swipe-track"
          onLostPointerCapture={handleLostPointerCapture}
          onPointerLeave={leave}
        >
          <GlassCard
            className="glass-swipe-card"
            except=".glass-swipe-actions"
            tint={tint}
            blur={blur}
            live={live}
            swell
            style={{ borderRadius: px(radius) }}
            onPointerDown={begin}
          >
            {leading !== undefined && leading !== null && <div className="glass-swipe-leading">{leading}</div>}
            <div className="glass-swipe-copy" dir="auto">
              <strong>{item.title}</strong>
              <p>{item.description}</p>
            </div>
            {trailing !== undefined && trailing !== null && <div className="glass-swipe-trailing">{trailing}</div>}
            {actions.length > 0 && (
              <button
                ref={toggleRef}
                className="glass-swipe-toggle"
                type="button"
                aria-label={`${open ? closeLabel : openLabel}: ${item.title}`}
                aria-expanded={open}
                aria-controls={actionsId}
                onClick={() => onOpenChange(!open)}
              >
                <svg
                  viewBox="0 0 24 24"
                  width="18"
                  height="18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  {open ? <path d="m10 6 6 6-6 6" /> : <path d="M5 12h.01m6.99 0h.01m6.99 0h.01" />}
                </svg>
              </button>
            )}
          </GlassCard>
          {actions.length > 0 && (
            <div
              id={actionsId}
              ref={laneRef}
              className="glass-swipe-actions"
              aria-hidden={!open || undefined}
              onFocus={revealAction}
            >
              {activated &&
                actions.map((action) => {
                  const isClearTinted = materialOf(action) === 'clear' && (action.tint !== undefined || action.color)
                  return (
                    <GlassButton
                      key={action.id}
                      className={`glass-swipe-action${isClearTinted ? ' glass-swipe-action-tint' : ''}`}
                      type="button"
                      material={materialOf(action)}
                      tint={action.tint}
                      pull={false}
                      live={live}
                      disabled={action.disabled}
                      style={actionStyle(action)}
                      onClick={() => select(action)}
                    >
                      {action.label}
                    </GlassButton>
                  )
                })}
            </div>
          )}
        </div>
      </div>
    </li>
  )
}

interface DisplayEntry {
  item: GlassSwipeListItem
  leaving: boolean
  actions: readonly GlassSwipeListAction[]
  key: string
}

function mergeItems(
  prev: DisplayEntry[],
  nextItems: readonly GlassSwipeListItem[],
  actionsFor: (item: GlassSwipeListItem) => readonly GlassSwipeListAction[],
  generationRef: { current: number },
): DisplayEntry[] {
  const nextIds = new Set(nextItems.map((item) => item.id))
  const prevById = new Map(prev.map((entry) => [entry.item.id, entry]))

  const merged: DisplayEntry[] = []
  let nextIdx = 0

  for (const old of prev) {
    if (!nextIds.has(old.item.id)) {
      // Removed item: keep it in place as leaving until its exit animation finishes.
      merged.push(old.leaving ? old : { ...old, leaving: true })
    } else {
      while (nextIdx < nextItems.length && !prevById.has(nextItems[nextIdx].id)) {
        const added = nextItems[nextIdx++]
        merged.push({
          item: added,
          leaving: false,
          actions: actionsFor(added),
          key: `${String(added.id)}:${++generationRef.current}`,
        })
      }
      if (nextIdx < nextItems.length) {
        const current = nextItems[nextIdx++]
        const previous = prevById.get(current.id)
        const key = previous && !previous.leaving ? previous.key : `${String(current.id)}:${++generationRef.current}`
        merged.push({
          item: current,
          leaving: false,
          actions: actionsFor(current),
          key,
        })
      }
    }
  }

  while (nextIdx < nextItems.length) {
    const added = nextItems[nextIdx++]
    const previous = prevById.get(added.id)
    const key = previous && !previous.leaving ? previous.key : `${String(added.id)}:${++generationRef.current}`
    merged.push({
      item: added,
      leaving: false,
      actions: actionsFor(added),
      key,
    })
  }

  // Also ensure any reordered items match nextItems' order exactly for live entries.
  const leavingMap = new Map<number, DisplayEntry[]>()
  let liveSeen = 0
  for (const entry of merged) {
    if (entry.leaving) {
      const bucket = leavingMap.get(liveSeen) ?? []
      bucket.push(entry)
      leavingMap.set(liveSeen, bucket)
    } else {
      liveSeen++
    }
  }

  const ordered: DisplayEntry[] = []
  const byId = new Map(merged.filter((e) => !e.leaving).map((e) => [e.item.id, e]))
  for (let i = 0; i < nextItems.length; i++) {
    const pending = leavingMap.get(i)
    if (pending) ordered.push(...pending)
    const item = nextItems[i]
    const existing = byId.get(item.id)
    ordered.push(
      existing
        ? { ...existing, item, actions: actionsFor(item), leaving: false }
        : { item, actions: actionsFor(item), leaving: false, key: `${String(item.id)}:${++generationRef.current}` },
    )
  }
  const trailing = leavingMap.get(liveSeen)
  if (trailing) ordered.push(...trailing)
  return ordered
}

export function GlassSwipeList({
  items,
  actions,
  exitAnimation = 'particles',
  gap = 12,
  radius = 22,
  actionRadius = 18,
  tint,
  blur,
  live,
  openLabel = 'Show actions',
  closeLabel = 'Hide actions',
  openItem: controlledOpen,
  defaultOpenItem = null,
  onOpenItemChange,
  onAction,
  renderLeading,
  renderTrailing,
  maxHeight,
  className = '',
  style,
}: GlassSwipeListProps) {
  const isControlled = controlledOpen !== undefined
  const [uncontrolledOpen, setUncontrolledOpen] = useState<GlassSwipeListId | null>(defaultOpenItem)
  const openItem = isControlled ? controlledOpen : uncontrolledOpen

  const setOpenItem = useCallback(
    (next: GlassSwipeListId | null) => {
      if (!isControlled) setUncontrolledOpen(next)
      onOpenItemChange?.(next)
    },
    [isControlled, onOpenItemChange],
  )

  const actionsFor = useCallback(
    (item: GlassSwipeListItem) => item.actions ?? actions ?? [],
    [actions],
  )

  const generationRef = useRef(0)
  const [entries, setEntries] = useState<DisplayEntry[]>(() =>
    items.map((item) => ({
      item,
      leaving: false,
      actions: item.actions ?? actions ?? [],
      key: `${String(item.id)}:${++generationRef.current}`,
    })),
  )

  const prevInputsRef = useRef({ items, actions })
  useEffect(() => {
    if (prevInputsRef.current.items === items && prevInputsRef.current.actions === actions) return
    prevInputsRef.current = { items, actions }
    setEntries((prev) => mergeItems(prev, items, actionsFor, generationRef))
  }, [items, actions, actionsFor])

  // Close openItem if the item disappears or loses all actions.
  useEffect(() => {
    if (openItem === null) return
    const available = items.some((item) => item.id === openItem && actionsFor(item).length > 0)
    if (!available) setOpenItem(null)
  }, [openItem, items, actionsFor, setOpenItem])

  const setOpen = useCallback(
    (id: GlassSwipeListId, open: boolean) => {
      if (open || openItem === id) setOpenItem(open ? id : null)
    },
    [openItem, setOpenItem],
  )

  const select = useCallback(
    (action: GlassSwipeListAction, item: GlassSwipeListItem) => {
      setOpenItem(null)
      onAction?.(action, item)
    },
    [onAction, setOpenItem],
  )

  const handleLeaveDone = useCallback((id: GlassSwipeListId) => {
    setEntries((prev) => prev.filter((entry) => !(entry.leaving && entry.item.id === id)))
  }, [])

  return (
    <ul
      className={`glass-swipe-list${className ? ` ${className}` : ''}`}
      role="list"
      tabIndex={-1}
      style={{
        gap: typeof gap === 'number' ? `${gap}px` : gap,
        ...(maxHeight !== undefined
          ? { maxHeight: typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight, overflowY: 'auto', overscrollBehavior: 'contain' }
          : null),
        ...style,
      }}
    >
      {entries.map((entry) => (
        <GlassSwipeListRow
          key={entry.key}
          item={entry.item}
          actions={entry.actions}
          open={!entry.leaving && openItem === entry.item.id}
          leaving={entry.leaving}
          exitAnimation={exitAnimation}
          radius={radius}
          actionRadius={actionRadius}
          tint={tint}
          blur={blur}
          live={live}
          openLabel={openLabel}
          closeLabel={closeLabel}
          leading={renderLeading?.(entry.item)}
          trailing={renderTrailing?.(entry.item)}
          onOpenChange={(open) => setOpen(entry.item.id, open)}
          onAction={(action) => select(action, entry.item)}
          onLeaveDone={handleLeaveDone}
        />
      ))}
    </ul>
  )
}

export default GlassSwipeList
