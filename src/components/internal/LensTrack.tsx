import React, { useRef } from 'react';
import { useLensTrack } from '../../engine/lensTrack';
import { useRefraction } from '../../engine/refraction';
import { Water } from '../GlassEffect/Water';
import { useGlassBackdrop, type GlassBackdrop } from '../GlassEffect/adapt';
import { useGlassMaterial } from '../GlassEffect/material';
import './LensTrack.css';

export interface LensTrackProps {
  items: React.ReactNode[];
  labels: string[];
  backdrop?: React.RefObject<GlassBackdrop | null>;
  index: number;
  onChange?: (index: number) => void;
  variant: 'tabbar' | 'segmented';
  intensity?: number;
  className?: string;
  style?: React.CSSProperties;
  'aria-label'?: string;
}

export function LensTrack({
  items,
  labels,
  backdrop,
  index,
  onChange,
  variant,
  intensity = 5,
  className,
  style,
  'aria-label': ariaLabel,
}: LensTrackProps) {
  const bar = useRef<HTMLDivElement>(null);
  const glass = useRef<HTMLSpanElement>(null);
  const lens = useRef<HTMLSpanElement>(null);
  const select = useRef<HTMLSpanElement>(null);
  const strength = Math.max(1, Math.min(10, intensity)) / 5;
  const tabbar = variant === 'tabbar';

  const material = useGlassMaterial();
  const [accelerated, setAccelerated] = React.useState(false);
  const media = !material.opaque ? backdrop : undefined;
  useGlassBackdrop(bar, media);
  useRefraction(glass, {
    kind: 'surface', profile: 'carrier', strength, ior: material.ior, dispersion: material.dispersion,
  }, !material.opaque);
  // The deep lens samples the scene. The live item gets a separate,
  // shallower displacement field with a protected text baseline.
  useRefraction(lens, {
    kind: 'lens', strength, ior: material.ior, dispersion: material.dispersion,
    profile: 'selection', bezel: tabbar ? 24 : 16,
    // The overhang samples the page outside the carrier. Preserve the
    // actual carrier boundary instead of stretching it over the whole lip.
    zoom: tabbar ? 1.04 : 1.1, stretch: 1, inset: tabbar ? 4 : 6,
  }, !material.opaque && !(media && accelerated));

  useLensTrack(
    { bar, glass, lens, select },
    {
      count: items.length,
      index,
      onSelect: (next) => onChange?.(next),
      overhang: tabbar ? 8 : 12,
      spread: tabbar ? .29 : .21,
      viscosity: material.viscosity,
      still: material.motion === 'still',
    },
  );

  return (
    <div
      ref={bar}
      role="tablist"
      dir={style?.direction === 'ltr' || style?.direction === 'rtl' ? style.direction : undefined}
      aria-label={ariaLabel}
      className={['lg-track', `lg-track--${variant}`, className].filter(Boolean).join(' ')}
      data-liquid-glass=""
      data-still={material.motion === 'still' || undefined}
      style={{ ...style, '--lg-count': Math.max(1, items.length), '--lg-index': index } as React.CSSProperties}
    >
      <span ref={glass} className="lg-glass lg-track__glass" data-lg-opaque={material.opaque ? '' : undefined} aria-hidden="true" />
      <span ref={select} className="lg-track__select" hidden={!items.length} aria-hidden="true" />
      {items.map((item, i) => (
        <button
          key={i}
          type="button"
          role="tab"
          data-lg-item={i}
          aria-selected={i === index}
          aria-label={labels[i]}
          tabIndex={i === index ? 0 : -1}
          className="lg-track__item"
        >
          {item}
        </button>
      ))}
      <span ref={lens} className="lg-glass lg-track__lens" data-lg-opaque={material.opaque ? '' : undefined} aria-hidden="true">
        {media && <Water backdrop={media} onActive={setAccelerated} trackMotion
          config={{ ...material, strength, bevel: 1, blur: .35, interactive: true }} />}
      </span>
    </div>
  );
}
