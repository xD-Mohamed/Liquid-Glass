import React, { forwardRef, type CSSProperties, type ForwardRefExoticComponent, type HTMLAttributes, type RefAttributes } from "react";

import { cx } from "./internal/cx";

export interface SpinnerProps extends HTMLAttributes<HTMLSpanElement> {
  /** How wide it is: `sm` (16px), `md` (20px), `lg` (32px), or a custom px number. */
  size?: "sm" | "md" | "lg" | number;
  /** Optional spoke color (defaults to bold blue `#007aff` standalone, `currentColor` inside buttons). */
  accentColor?: string;
}

const SPOKES = [0, 1, 2, 3, 4, 5, 6, 7];

/** Spokes that light in turn while something of unknown length goes on, as a macOS spinning progress indicator. */
export const Spinner: ForwardRefExoticComponent<SpinnerProps & RefAttributes<HTMLSpanElement>> = /* @__PURE__ */ forwardRef<
  HTMLSpanElement,
  SpinnerProps
>(function Spinner({ size, accentColor, color, className, style, ...props }, ref) {
  const spokeColor = accentColor ?? color;
  const sizeToken = typeof size === "string" ? size : undefined;
  const sizePx = typeof size === "number" && Number.isFinite(size) ? Math.max(8, size) : undefined;
  const mergedStyle =
    spokeColor || sizePx !== undefined
      ? ({
          ...style,
          ...(spokeColor ? { "--gl-spinner-color": spokeColor } : {}),
          ...(sizePx !== undefined ? { "--gl-spinner-size": `${sizePx}px` } : {}),
        } as CSSProperties)
      : style;
  return (
    <span
      ref={ref}
      role="progressbar"
      aria-label={props["aria-labelledby"] ? undefined : "Loading"}
      className={cx("gl-spinner", className)}
      data-size={sizeToken}
      style={mergedStyle}
      {...props}
    >
      {SPOKES.map((spoke) => (
        <span key={spoke} aria-hidden />
      ))}
    </span>
  );
});
