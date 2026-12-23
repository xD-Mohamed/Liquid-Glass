import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { GlassEffect, useGlassMaterial, type GlassEffectProps } from '../GlassEffect';
import { glassRadius } from '../GlassEffect/material';
import { animateSurface, type Surface } from './motion';
import type { GlassEffectTransition } from './geometry';
import { observe } from './observe';
import './GlassEffectContainer.css';

const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect;
type ID = string | number;
const Union = /* @__PURE__ */ createContext<ID | undefined>(undefined);

export interface GlassEffectUnionProps {
  unionID: ID;
  children?: React.ReactNode;
}

/** Give descendant GlassEffectItems a common union ID without affecting layout. */
export function GlassEffectUnion({ unionID, children }: GlassEffectUnionProps) {
  return <Union.Provider value={unionID}>{children}</Union.Provider>;
}

export interface GlassEffectItemProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Stable identifier within this container, even if a control is remounted. */
  glassEffectID?: ID;
  /** Members sharing this ID always use a single bounding capsule. */
  unionID?: ID;
  transition?: GlassEffectTransition;
}

/** Use native controls inside the item. The parent supplies the glass. */
export const GlassEffectItem = /* @__PURE__ */ React.forwardRef<HTMLDivElement, GlassEffectItemProps>(
  function GlassEffectItem({ glassEffectID, unionID, transition, className, children, dangerouslySetInnerHTML, ...props }, ref) {
    const group = useContext(Union);
    return <div {...props} ref={ref} className={['lg-effect-item', className].filter(Boolean).join(' ')}
      data-lg-effect-item="" data-lg-effect-id={glassEffectID} data-lg-union-id={unionID ?? group}
      data-lg-transition={transition}>
      <div className="lg-effect-face" dangerouslySetInnerHTML={dangerouslySetInnerHTML}>{children}</div>
    </div>;
  },
);

type MaterialOptions = Omit<GlassEffectProps, 'children' | 'dangerouslySetInnerHTML' | 'id'>;

export interface GlassEffectContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Proximity threshold in CSS pixels (default 16). Use CSS gap for layout. */
  spacing?: number;
  /** Default animation for items appearing and disappearing. */
  transition?: GlassEffectTransition;
  glass?: MaterialOptions;
}

/** A local namespace for glass IDs. Each connected set shares a single
 * refracting surface, independently of the controls' layout or DOM order. */
export const GlassEffectContainer = /* @__PURE__ */ React.forwardRef<HTMLDivElement, GlassEffectContainerProps>(
  function GlassEffectContainer({ spacing = 16, transition = 'matchedGeometry', glass, children, className, ...props }, ref) {
    return (
      <div {...props} ref={ref} className={['lg-effect-container', className].filter(Boolean).join(' ')}
        data-lg-effect-container="">
        {glass?.variant !== 'identity' && <Layer glass={glass} spacing={spacing} transition={transition} />}
        <Union.Provider value={undefined}>{children}</Union.Provider>
      </div>
    );
  },
);

function Layer({ glass, spacing, transition }: Pick<GlassEffectContainerProps, 'glass'> &
    Required<Pick<GlassEffectContainerProps, 'spacing' | 'transition'>>) {
  const layer = useRef<HTMLDivElement>(null);
  const current = useRef<Surface[]>([]);
  const [surfaces, setSurfaces] = useState<Surface[]>([]);
  const commit = useCallback((next: Surface[]) => {
    current.current = next;
    setSurfaces(next);
  }, []);
  const retire = useCallback((removed: Surface) => {
    if (current.current.includes(removed)) commit(current.current.filter(s => s !== removed));
  }, [commit]);
  const material = useGlassMaterial(glass);
  const still = material.motion === 'still';
  const interactive = glass?.interactive !== false && !material.opaque;
  const r = glassRadius(glass?.shape ?? 'capsule', glass?.radius);
  const radius = typeof r === 'number' ? r : r.endsWith('px') && isFinite(parseFloat(r)) ? Math.max(0, parseFloat(r)) : Infinity;
  useLayout(() => observe(layer.current!, {
    spacing: Number.isFinite(spacing) ? Math.max(0, spacing) : 16, transition, radius, still, interactive,
  }, current, commit), [spacing, transition, radius, still, interactive, commit]);

  return (
    <div className="lg-effect-layer" ref={layer} aria-hidden="true">
      {surfaces.map(surface => <Pane key={surface.key} surface={surface} glass={glass} retire={retire} />)}
    </div>
  );
}

function Pane({ surface, glass, retire }: {
  surface: Surface; glass?: MaterialOptions; retire: (s: Surface) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayout(() => animateSurface(ref.current!, surface, () => retire(surface)), [surface, retire]);
  const { x, y, w, h, path } = surface;
  return (
    <div ref={ref} className="lg-effect-pane" data-lg-exit={surface.exit || undefined}
      style={{ left: x, top: y, width: w, height: h }}>
      <GlassEffect {...glass} interactive={false} data-lg-neck={path ? '' : undefined}
        style={{ ...glass?.style, width: '100%', height: '100%', ...(path && { '--lg-neck': `path('${path}')` }) }} />
      {path && <Contour surface={surface} />}
    </div>
  );
}

// An outside-only stroke on the same nonzero-winding path as the glass.
// Masking removes the inner arcs where a neck meets an item.
function Contour({ surface: { key, path, w, h } }: { surface: Surface }) {
  const mask = 'lg-cut-' + key;
  const edge = 'lg-edge-' + key;
  return (
    <svg className="lg-effect-contour" width={w} height={h} focusable="false">
      <defs>
        <mask id={mask} maskUnits="userSpaceOnUse" x="-4" y="-4" width={w + 8} height={h + 8}>
          <rect x="-4" y="-4" width={w + 8} height={h + 8} fill="white" />
          <path d={path} fill="black" />
        </mask>
        <linearGradient id={edge} x2="20%" y2="100%">
          <stop stopColor="white" stopOpacity=".95" />
          <stop offset=".47" stopColor="white" stopOpacity=".18" />
          <stop offset=".78" stopColor="#223" stopOpacity=".18" />
          <stop offset="1" stopColor="white" stopOpacity=".78" />
        </linearGradient>
      </defs>
      <g mask={`url(#${mask})`} fill="none">
        <path d={path} stroke="var(--lg-edge)" strokeWidth="3.5" />
        <path d={path} stroke={`url(#${edge})`} strokeWidth="2" />
      </g>
    </svg>
  );
}
