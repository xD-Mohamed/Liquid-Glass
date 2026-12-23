import React from 'react';

export interface GlassBackgroundExtensionProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  edge?: 'top' | 'bottom' | 'left' | 'right';
  distance?: number | string;
  blur?: number;
  wrapperStyle?: React.CSSProperties;
}

/** A mirrored, softened continuation of an image beneath adjacent chrome. */
export const GlassBackgroundExtension = /* @__PURE__ */ React.forwardRef<HTMLImageElement, GlassBackgroundExtensionProps>(
  function GlassBackgroundExtension({
    src, alt, edge = 'left', distance = '25%', blur = 18, style, wrapperStyle,
    srcSet, sizes, crossOrigin, referrerPolicy, ...rest
  }, ref) {
    const vertical = edge === 'top' || edge === 'bottom';
    const inset = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }[edge];
    const transform = vertical ? 'scaleY(-1)' : 'scaleX(-1)';
    const size = typeof distance === 'number' ? distance + 'px' : distance;
    const slice = 'calc(100% - ' + size + ')';
    const clipPath = 'inset(' + ({ top: slice + ' 0 0', bottom: '0 0 ' + slice,
      left: '0 0 0 ' + slice, right: '0 ' + slice + ' 0 0' })[edge] + ')';
    const source = { src, srcSet, sizes, crossOrigin, referrerPolicy };
    const image = { display: 'block', width: '100%', height: '100%', objectFit: 'cover', ...style } as React.CSSProperties;
    return (
      <span style={{ position: 'relative', display: 'block', ...wrapperStyle }}>
        <span aria-hidden="true" style={{
          position: 'absolute', pointerEvents: 'none', overflow: 'hidden', [inset]: '100%',
          width: '100%', height: '100%', clipPath, ...(vertical ? { left: 0 } : { top: 0 }),
        }}>
          <img {...source} alt="" draggable={false} style={{
            ...image, position: 'absolute', [inset]: 0,
            transform, filter: 'blur(' + Math.max(0, blur) + 'px)',
          }} />
        </span>
        <img ref={ref} {...rest} {...source} alt={alt} style={image} />
      </span>
    );
  },
);
