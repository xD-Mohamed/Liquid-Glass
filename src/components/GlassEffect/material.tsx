import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { clamp } from '../../engine/spring';

export type GlassVariant = 'regular' | 'glass' | 'clear' | 'tinted' | 'identity';
export type GlassGeometry = 'capsule' | 'circle' | 'ellipse' | 'rectangle' | 'rounded';

export interface GlassMaterial {
  /** Normalized optical depth. Zero retains the original surface profile. */
  depth?: number;
  /** Changes inertia and damping without delaying the initial highlight. */
  viscosity?: number;
  /** Amount of colour in a tinted surface. */
  tintStrength?: number;
  /** Increase opacity for busy backgrounds. */
  frosting?: number;
  /** Split the rim into RGB channels. Three filter passes when enabled. */
  dispersion?: number;
  /** Index of refraction, 1–2.5. */
  ior?: number;
  /** 'ambient' is a compatibility alias for 'interactive'. Still surfaces remain stationary. */
  motion?: 'interactive' | 'ambient' | 'still';
  /** Solid fallback independent of OS preference. */
  opaque?: boolean;
}

const defaults: Required<GlassMaterial> = {
  depth: 0.76, viscosity: 0.72, tintStrength: 0.36, frosting: 0,
  dispersion: 0, ior: 1.5, motion: 'interactive', opaque: false,
};
const Material = /* @__PURE__ */ createContext(defaults);

/** Web counterpart to appearsActive. Subscribe once at the window or toolbar root. */
export function useGlassWindowActive() {
  const [active, setActive] = useState(true);
  useEffect(() => {
    const update = () => setActive(!document.hidden && document.hasFocus());
    window.addEventListener('focus', update);
    window.addEventListener('blur', update);
    document.addEventListener('visibilitychange', update);
    update();
    return () => {
      window.removeEventListener('focus', update);
      window.removeEventListener('blur', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  return active;
}

export function bounded(value: number | undefined, fallback: number, min = 0, max = 1) {
  return value !== undefined && Number.isFinite(value) ? clamp(value, min, max) : fallback;
}

/** A nested provider only changes the options it specifies. No wrapper element. */
export function GlassProvider({ children, ...props }: GlassMaterial & { children?: React.ReactNode }) {
  const material = useGlassMaterial(props);
  return <Material.Provider value={material}>{children}</Material.Provider>;
}

export function useGlassMaterial({
  depth, viscosity, tintStrength, frosting, dispersion, ior, motion, opaque,
}: GlassMaterial = {}) {
  const parent = useContext(Material);
  return useMemo(() => ({
    depth: bounded(depth, parent.depth),
    viscosity: bounded(viscosity, parent.viscosity),
    tintStrength: bounded(tintStrength, parent.tintStrength),
    frosting: bounded(frosting, parent.frosting),
    dispersion: bounded(dispersion, parent.dispersion),
    ior: bounded(ior, parent.ior, 1, 2.5),
    motion: motion ?? parent.motion,
    opaque: opaque ?? parent.opaque,
  }), [parent, depth, viscosity, tintStrength, frosting, dispersion, ior, motion, opaque]);
}

export function glassRadius(shape: GlassGeometry, radius?: number | string) {
  if (shape === 'circle' || shape === 'ellipse') return '50%';
  if (shape === 'rectangle') return 0;
  if (shape === 'capsule') return 9999;
  return typeof radius === 'number' ? bounded(radius, 24, 0, 9999) : radius ?? 24;
}
