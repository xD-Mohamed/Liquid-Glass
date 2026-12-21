import React, { forwardRef, type CSSProperties, type ForwardRefExoticComponent, type HTMLAttributes, type RefAttributes } from "react";

import { cx } from "./internal/cx";

export interface ProgressProps extends HTMLAttributes<HTMLDivElement> {
  /** How far along it is, from 0 to `max`. Left out, it isn't known, and the bar keeps moving. */
  value?: number;
  max?: number;
  /** Bar thickness preset (`sm` 4px, `md` 6px, `lg` 10px) or custom height in px. */
  size?: "sm" | "md" | "lg" | number;
  /** Optional fill color (defaults to bold blue `#007aff`). */
  accentColor?: string;
}

/** A bar that fills as something gets done, as a macOS progress bar. */
export const Progress: ForwardRefExoticComponent<ProgressProps & RefAttributes<HTMLDivElement>> = /* @__PURE__ */ forwardRef<
  HTMLDivElement,
  ProgressProps
>(function Progress({ value, max = 1, size, accentColor, color, className, style, ...props }, ref) {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 1;
  const clampedValue =
    value == null
      ? undefined
      : Number.isNaN(value)
        ? 0
        : Math.min(safeMax, Math.max(0, value));
  const done = clampedValue === undefined ? undefined : clampedValue / safeMax;
  const fillColor = accentColor ?? color;
  const sizeToken = typeof size === "string" ? size : undefined;
  const heightPx = typeof size === "number" && Number.isFinite(size) ? Math.max(2, size) : undefined;
  const mergedStyle =
    done !== undefined || fillColor || heightPx !== undefined
      ? ({
          ...style,
          ...(done !== undefined ? { "--gl-progress": done } : {}),
          ...(fillColor ? { "--gl-progress-color": fillColor } : {}),
          ...(heightPx !== undefined ? { "--gl-progress-height": `${heightPx}px` } : {}),
        } as CSSProperties)
      : style;
  return (
    <div
      ref={ref}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={clampedValue}
      className={cx("gl-progress", className)}
      data-size={sizeToken}
      data-indeterminate={done === undefined ? "" : undefined}
      style={mergedStyle}
      {...props}
    >
      <span className="gl-progress-fill" />
    </div>
  );
});
