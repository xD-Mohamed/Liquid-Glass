import { clamp, smooth, tempoOf } from './engine'
import { followGlass } from './glass-layer'
import type { GlassSwipeListExitAnimation } from './swipe-list'
import { liquidExit } from './swipe-list-liquid'

const sweep = 250
const lifetime = 260
const feather = 36
const lift = 32

// Reuse a single soft highlight for the brighter grains instead of blurring every dot.
function highlight() {
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 32
  const ctx = sprite.getContext('2d')
  if (!ctx) return
  const glow = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
  glow.addColorStop(0, '#fff')
  glow.addColorStop(0.13, '#e3faff')
  glow.addColorStop(0.27, '#73d4ffd9')
  glow.addColorStop(0.43, '#6099ff66')
  glow.addColorStop(1, '#806fff00')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 32, 32)
  return sprite
}

// Only the leaving row owns a canvas. The glass itself stays on its last frame.
function overlay(row: HTMLElement, width: number, height: number, padding = 0) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const fullHeight = height + 2 * padding
  const ratio = Math.min(devicePixelRatio, 2, 2048 / width, 1024 / fullHeight)
  canvas.width = Math.ceil(width * ratio)
  canvas.height = Math.ceil(fullHeight * ratio)
  ctx.scale(ratio, ratio)
  canvas.style.cssText = `position:absolute;pointer-events:none;inset:-${padding}px 0 auto;width:100%;height:${fullHeight}px;z-index:1`
  row.append(canvas)
  return ctx
}

function scatter(row: HTMLElement, width: number, height: number) {
  const ctx = overlay(row, width, height, lift)
  if (!ctx) return

  const light = highlight()
  const top = row.previousElementSibling ? 0 : lift + 2
  const colors = ['#fff', '#bbecff', '#77dcff', '#428dff', '#9082ff']
  const dots = Array.from({ length: Math.min(640, Math.round(width * height / 60)) }, () => {
    const x = 14 + Math.random() * (width - 28)
    const y = 15 + Math.random() * (height - 30)
    const start = sweep * (width + feather - x) / (width + 2 * feather)
    return {
      x, y, start: start + (Math.random() - 0.5) * 32,
      life: lifetime * (0.55 + Math.random() * 0.45),
      dx: -10 - Math.random() * 54, dy: (Math.random() - 0.74) * 54,
      size: 0.45 + Math.random() ** 3 * 1.5, color: colors[Math.floor(Math.random() * colors.length)],
    }
  })
  return (ms: number) => {
    ctx.clearRect(0, 0, width, height + 2 * lift)
    for (const dot of dots) {
      const age = (ms - dot.start) / dot.life
      if (age < 0 || age >= 1) continue
      const drift = age * (2 - age)
      const x = dot.x + drift * dot.dx
      const y = lift + dot.y + drift * dot.dy - 13 * age * age
      const radius = dot.size * (1 - age * 0.65)
      ctx.globalAlpha = smooth(0, 0.14, age) * (1 - smooth(0.22, 1, age)) * clamp(x / 16) * smooth(top, top + 16, y)
      if (light && dot.size > 1.1) {
        const r = radius * 3.25
        ctx.drawImage(light, x - r, y - r, 2 * r, 2 * r)
      } else {
        ctx.fillStyle = dot.color
        ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
      }
    }
  }
}

// Each effect returns the fraction of row height to reclaim on this frame.
function exitMotion(kind: GlassSwipeListExitAnimation, row: HTMLElement, content: HTMLElement, width: number, height: number) {
  const style = content.style
  if (kind === 'liquid') {
    const ctx = overlay(row, width, height)
    if (ctx) return liquidExit(ctx, content, width, height)
    kind = 'scale'
  }
  if (kind === 'slide') {
    row.style.overflow = 'clip'
    return {
      duration: 380,
      draw(ms: number) {
        const t = clamp(ms / 245)
        style.transform = `translateX(${-100 * t * (0.48 + 0.52 * t)}%)`
        style.opacity = String(1 - smooth(0.55, 1, t))
        return smooth(145, 380, ms)
      },
    }
  }
  if (kind === 'scale') {
    return {
      duration: 330,
      draw(ms: number) {
        const t = smooth(0, 240, ms)
        style.transform = `scale(${1 - t * 0.48})`
        style.opacity = String(1 - t)
        return smooth(85, 330, ms)
      },
    }
  }
  if (kind === 'fold') {
    style.transformOrigin = '50% 10px'
    return {
      duration: 360,
      draw(ms: number) {
        const t = smooth(0, 360, ms)
        const angle = t * Math.PI / 2
        style.transform = `perspective(520px) rotateX(${-angle}rad)`
        style.opacity = String(1 - smooth(0.76, 1, t))
        return 1 - Math.cos(angle) / (1 + height * Math.sin(angle) / 520)
      },
    }
  }

  const draw = scatter(row, width, height)
  style.maskImage = `linear-gradient(to right, #000 calc(50% - ${feather}px), transparent calc(50% + ${feather}px))`
  style.maskSize = `calc(200% + ${feather * 2}px) 100%`
  return {
    duration: sweep + lifetime,
    draw(ms: number) {
      // The edge of the mask and the birth of each particle share one clock.
      const progress = clamp(ms / sweep)
      style.maskPosition = `${progress * 100}% 0`
      style.opacity = String(1 - smooth(0.12, 1, progress))
      style.translate = `${-progress * 16}px 0`
      draw?.(ms)
      return smooth(155, 425, ms)
    },
  }
}

export function dismissRow(element: Element, done: () => void, kind: GlassSwipeListExitAnimation) {
  const row = element as HTMLElement
  const list = row.parentElement
  const content = row.firstElementChild as HTMLElement
  if (!list || !row.isConnected) return done()

  if (row.contains(document.activeElement)) {
    const current = row.querySelector<HTMLElement>('.glass-swipe-toggle')
    const toggles = Array.from(list.querySelectorAll<HTMLElement>('.glass-swipe-row:not([inert]) .glass-swipe-toggle'))
    const index = current ? toggles.indexOf(current) : -1
    const target = toggles[index + 1] ?? toggles[index - 1] ?? list
    target.focus({ preventScroll: true })
  }
  row.inert = true
  row.setAttribute('data-glass-skip', '')
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.hidden) return done()

  const bounds = row.getBoundingClientRect()
  if (!bounds.width || !bounds.height || bounds.bottom <= 0 || bounds.top >= innerHeight ||
      bounds.right <= 0 || bounds.left >= innerWidth) return done()
  const width = row.offsetWidth
  const style = getComputedStyle(row)
  const height = parseFloat(style.height)
  const margin = parseFloat(style.marginBottom)
  const space = height + parseFloat(style.marginTop) + margin
  const gap = getComputedStyle(list).rowGap
  const motion = exitMotion(kind, row, content, width, height)
  const speed = tempoOf() === 'quick' ? 1.5 : 1
  const start = performance.now()
  function frame(now: number) {
    if (!row.isConnected) return done()
    const ms = Math.max(0, now - start) * speed
    if (ms >= motion.duration) {
      done()
      if (list?.childElementCount) followGlass(list)
      return
    }

    const close = motion.draw(ms)
    if (close > 0) {
      row.style.height = `${height - space * close}px`
      const hasSibling = row.previousElementSibling || row.nextElementSibling
      if (gap !== 'normal') row.style.marginBottom = hasSibling ? `calc(${margin}px - ${gap} * ${close})` : ''
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
