import React, { useImperativeHandle, useRef } from 'react';
import { usePress, type GlassHoverEffect } from '../../engine/press';
import { useRefraction } from '../../engine/refraction';
import { useGlassBackdrop, type GlassBackdrop } from './adapt';
import { Water } from './Water';
import {
  bounded, glassRadius, useGlassMaterial, type GlassGeometry, type GlassMaterial, type GlassVariant,
} from './material';
import './material.css';

export { GlassProvider, useGlassMaterial, useGlassWindowActive } from './material';
export type { GlassGeometry, GlassMaterial, GlassVariant } from './material';
export type { GlassBackdrop } from './adapt';

export interface GlassEffectProps extends React.HTMLAttributes<HTMLDivElement>, GlassMaterial {
  /** Supplied media refs use WebGL with automatic DOM fallback. Select DOM to force the lighter path. */
  renderer?: 'dom' | 'webgl';
  variant?: GlassVariant;
  shape?: GlassGeometry;
  radius?: number | string;
  tint?: string;
  /** Animate on press and follow pointer light. Leaves native scrolling and nested controls intact. */
  interactive?: boolean;
  hoverEffect?: GlassHoverEffect;
  intensity?: number;
  /** Bevel and thickness multiplier. */
  thickness?: number;
  /** Backdrop blur in CSS pixels. */
  blur?: number;
  /** Explicit background tone or a centered image/video/canvas to sample. */
  backdrop?: 'light' | 'dark' | React.RefObject<GlassBackdrop | null>;
  /** Match a custom CSS shape. The refraction field remains a rounded box. */
  clip?: React.CSSProperties['clipPath'];
}

/** Place the material behind arbitrary content, including other controls. */
export const GlassEffect = /* @__PURE__ */ React.forwardRef<HTMLDivElement, GlassEffectProps>(function GlassEffect({
  shape = 'capsule', radius, variant = 'regular', tint, interactive = true, intensity,
  thickness, blur, backdrop, clip, depth, ior, dispersion, motion, viscosity, frosting,
  tintStrength, opaque, renderer, hoverEffect, style, className, children, ...rest
}, forwardedRef) {
  const ref = useRef<HTMLDivElement>(null);
  useImperativeHandle(forwardedRef, () => ref.current!);
  const m = useGlassMaterial({ depth, ior, dispersion, motion, viscosity, frosting, tintStrength, opaque });
  const enabled = variant !== 'identity';
  const liquid = enabled && !m.opaque;
  const media = liquid && renderer !== 'dom' && typeof backdrop === 'object' ? backdrop : undefined;
  const [accelerated, setAccelerated] = React.useState(false);
  const borderRadius = style?.borderRadius ?? glassRadius(shape, radius);
  const bevel = bounded(thickness, 1, .5, 4);
  const clear = variant === 'clear';
  const ink = tint ?? (variant === 'tinted' ? 'var(--lg-accent)' : undefined);
  const blurPx = bounded(blur, (clear ? (media ? .35 : .68) : 3.8) + m.frosting * 12, 0, 56);
  const active = interactive && liquid && m.motion !== 'still';
  const strength = bounded(intensity, 5, 1, 10) / 5;
  useRefraction(ref, {
    kind: 'surface', depth: m.depth, dispersion: m.dispersion, ior: m.ior,
    strength,
    bezel: (10 + 10 * m.depth) * bevel,
    thickness: (15 + 14 * m.depth) * bevel,
    geometryKey: String(borderRadius),
  }, liquid && !(media && accelerated));
  usePress(ref, {
    disabled: !active, hoverEffect, materialOnly: !media,
    viscosity: m.viscosity, passive: true, grow: .055, stretch: .14, lean: 7,
  });
  useGlassBackdrop(ref, liquid && typeof backdrop === 'object' ? backdrop : undefined);

  const appearance = {
    '--lg-depth': m.depth,
    '--lg-glass-blur': blurPx + 'px',
    '--lg-density': (clear ? 11 : 72) + '%',
    '--lg-frost': m.frosting * (clear ? 62 : 28) + '%',
    '--lg-host-tint': ink ? 'color-mix(in srgb, ' + ink + ' ' + m.tintStrength * 100 + '%, transparent)' : 'transparent',
    '--lg-clip': clip ?? 'none',
  };
  return (
    <div
      {...rest}
      ref={ref}
      className={[enabled && 'lg-glass lg-glass--host lg-effect', className].filter(Boolean).join(' ') || undefined}
      data-liquid-glass={enabled ? '' : undefined}
      data-lg-variant={enabled ? variant : undefined}
      data-lg-clip={enabled && clip ? '' : undefined}
      data-lg-motion={liquid ? m.motion : undefined}
      data-lg-flex={active && !media ? '' : undefined}
      data-lg-opaque={enabled && m.opaque ? '' : undefined}
      data-lg-backdrop={enabled && typeof backdrop === 'string' ? backdrop : undefined}
      style={{ borderRadius, ...(shape === 'circle' ? { aspectRatio: '1' } : {}), ...(enabled ? appearance : {}), ...style }}
    >
      {media && <Water backdrop={media} onActive={setAccelerated}
        config={{ ...m, bevel, blur: blurPx, strength, interactive }} />}
      {children}
    </div>
  );
});
