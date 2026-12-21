import { drawDom } from './dom-snapshot'
import { lerp, smooth } from './engine'

// Blend squared cross sections. When a neck reaches zero the outline separates
// into droplets, and the same calculation joins them again as their centres meet.
function merge(a: number, b: number, softness: number) {
  const overlap = Math.max(0, softness - Math.abs(a - b))
  return Math.max(a, b) + overlap * overlap / (4 * softness)
}

function silhouette(span: number, neck: number, radius: number, left: number, right: number, bend: number) {
  const shape = new Path2D()
  if (span < radius * 0.24) {
    shape.arc(0, 0, radius, 0, Math.PI * 2)
    return shape
  }
  const extent = span + Math.max(radius, left, right, neck)
  const steps = Math.min(320, Math.ceil(extent * 4))
  const softness = radius * radius * 0.86
  const edge: number[] = []
  for (let i = 0; i <= steps; i++) {
    const x = extent * (2 * i / steps - 1)
    const distance = Math.abs(x) - span
    const taper = Math.sin(Math.PI * Math.min(1, Math.abs(x) / span))
    const bridge = neck * Math.abs(neck) * (1 - 0.46 * taper) - Math.max(distance, 0) ** 2
    const side = (x < 0 ? left : right) ** 2 - distance ** 2
    const area = merge(merge(bridge, side, softness), radius * radius - x * x, softness)
    if (area > 0 && i < steps) {
      const y = Math.sqrt(area)
      const offset = bend * Math.sign(x) * smooth(0, span, Math.abs(x))
      if (!edge.length) shape.moveTo(x - extent / steps, offset)
      shape.lineTo(x, offset - y)
      edge.push(x, offset + y)
    } else if (edge.length) {
      shape.lineTo(x - extent / steps, bend * Math.sign(x) * smooth(0, span, Math.abs(x)))
      for (let j = edge.length - 2; j >= 0; j -= 2) shape.lineTo(edge[j], edge[j + 1])
      shape.closePath()
      edge.length = 0
    }
  }
  return shape
}

// Take a small colour sample once. The moving glass carries the colours of the
// actual card, including slot artwork and exposed actions.
function reflection(content: HTMLElement) {
  const sample = document.createElement('canvas')
  sample.width = 20
  sample.height = 5
  const ctx = sample.getContext('2d')
  if (!ctx) return
  const bounds = content.getBoundingClientRect()
  ctx.scale(sample.width / bounds.width, sample.height / bounds.height)
  try {
    drawDom(ctx, content, { origin: bounds, region: bounds })
  } catch {
    // A custom slot that cannot be sampled still leaves with the clear glass surface.
    return
  }
  return sample
}

export function liquidExit(ctx: CanvasRenderingContext2D, content: HTMLElement, width: number, height: number) {
  const sample = reflection(content)
  const half = Math.max(1, Math.min((width - 28) / 2, (height - 20) / 2))
  const travel = Math.max(0, width / 2 - 14 - half)
  const duration = 620
  return {
    duration,
    draw(ms: number) {
      const t = ms / duration
      const melt = smooth(0.02, 0.32, t)
      const join = smooth(0.2, 0.82, t)
      const vanish = smooth(0.71, 1, t)
      const close = smooth(0.56, 1, t)
      content.style.opacity = String(1 - melt)
      content.style.transform = `scale(${1 - 0.1 * melt}, ${1 - 0.36 * melt})`
      ctx.clearRect(0, 0, width, height)
      if (vanish > 0.995) return close

      const span = travel * (1 - join)
      const neck = half * (1 - smooth(0.06, 0.5, t) - smooth(0.47, 0.59, t))
      // Leave enough vertical space for the bead as the next row moves up.
      const radius = half * Math.min(1 - close, (1 - melt * 0.42 + smooth(0.56, 0.72, t) * 0.16) * (1 - vanish))
      const left = radius * lerp(1, 0.62, melt)
      const right = radius * lerp(1, 0.78, melt)
      const bend = -Math.sin(join * Math.PI) * radius * 0.48
      const shape = silhouette(span, neck, radius, left, right, bend)
      const r = Math.max(radius, neck)
      const spread = span + r
      ctx.save()
      ctx.translate(width / 2, lerp(height / 2, 10, close))
      ctx.globalAlpha = melt * (1 - vanish)
      const surface = ctx.createLinearGradient(0, -r, 0, r)
      surface.addColorStop(0, '#ffffffed')
      surface.addColorStop(0.16, '#c9edff9e')
      surface.addColorStop(0.48, '#82b5e452')
      surface.addColorStop(0.82, '#5276b688')
      surface.addColorStop(1, '#edffffee')
      ctx.fillStyle = surface
      ctx.fill(shape)
      ctx.save()
      ctx.clip(shape)
      if (sample) {
        // The underside reflects a vertically inverted strip of the receding row.
        ctx.globalAlpha *= 0.64 - 0.46 * join
        ctx.drawImage(sample, -spread, -r, 2 * spread, 2 * r)
        ctx.scale(1, -1)
        ctx.drawImage(sample, -spread, -r, 2 * spread, r * 0.56)
      }
      ctx.restore()
      ctx.lineJoin = 'round'
      ctx.strokeStyle = '#26406542'
      ctx.lineWidth = 1.4
      ctx.stroke(shape)
      ctx.clip(shape)
      // Soften the inner edge where the glass turns away from the light.
      const rim = ctx.createLinearGradient(-spread, -r, spread, r)
      rim.addColorStop(0, '#39608655')
      rim.addColorStop(0.42, '#80baff55')
      rim.addColorStop(0.72, '#33518977')
      rim.addColorStop(1, '#b9faff83')
      ctx.lineWidth = Math.min(6, radius * 0.32)
      ctx.strokeStyle = rim
      ctx.stroke(shape)
      ctx.lineWidth *= 0.48
      ctx.strokeStyle = '#ffffffc9'
      ctx.stroke(shape)
      // A highlight follows each rounded lobe until it merges into the centre.
      const sideLight = smooth(radius, 2 * radius, span)
      for (const [x, y, size, alpha] of [[-span, -bend, left, sideLight], [span, bend, right, sideLight], [0, 0, radius, 1]]) {
        ctx.globalAlpha = melt * (1 - vanish) * alpha
        ctx.fillStyle = '#ffffffef'
        ctx.beginPath()
        ctx.ellipse(x - size * 0.29, y - size * 0.62, size * 0.29, size * 0.085, -0.37, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#cefcffbb'
        ctx.beginPath()
        ctx.ellipse(x + size * 0.31, y + size * 0.58, size * 0.4, size * 0.1, -0.5, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
      return close
    },
  }
}
