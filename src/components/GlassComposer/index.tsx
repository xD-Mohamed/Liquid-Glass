import React, { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { GlassEffect, useGlassMaterial } from '../GlassEffect';
import { usePress } from '../../engine/press';
import './composer.css';

const layout = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export type GlassComposerSize = 'sm' | 'md' | 'lg';

export interface GlassComposerProps
  extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    'value' | 'defaultValue' | 'onChange' | 'onSubmit' | 'children' | 'rows'> {
  /** Control scale (`sm` | `md` | `lg`, default `md`). */
  size?: GlassComposerSize;
  /** Custom accent color for caret and send button (defaults to `--lg-accent` / `#007aff`). */
  accentColor?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Resolve when delivery succeeds. Returning false or rejecting keeps the draft. */
  onSend: (message: string) => void | boolean | Promise<void | boolean>;
  onSendError?: (error: unknown) => void;
  /** Leading and trailing controls remain available in the compact state. */
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  /** Additional actions below the text, revealed on focus or when typing. */
  tools?: React.ReactNode;
  /** App-owned previews, rendered above the text. */
  attachments?: React.ReactNode;
  sendIcon?: React.ReactNode;
  sendLabel?: string;
  /** A value greater than one allows the field to grow with its content. */
  lineLimit?: number;
  /** Defaults to Enter on desktop, newline for the on-screen keyboard. */
  submitOnEnter?: boolean;
  /** Optional app validation. Set true to allow attachment-only messages. */
  canSend?: boolean;
}

const arrow = (
  <svg aria-hidden="true" viewBox="0 0 24 24" width="23" height="23" stroke="currentColor"
    strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" fill="none">
    <path d="M12 20V4m-7 7 7-7 7 7" />
  </svg>
);

/** A single glass surface. Only the underlying material resizes. The textarea,
 * selection, focus and button nodes survive every transition. */
export const GlassComposer = /* @__PURE__ */ React.forwardRef<HTMLTextAreaElement, GlassComposerProps>(
  function GlassComposer({
    value, defaultValue = '', onChange, onSend, onSendError, leading, trailing, tools, attachments,
    sendLabel = 'Send', sendIcon = arrow, lineLimit = 6, canSend, submitOnEnter, size = 'md', accentColor,
    className, style, disabled, readOnly, placeholder = 'Message', dir, onKeyDown, ...field
  }, forwardedRef) {
    const input = useRef<HTMLTextAreaElement>(null);
    const shell = useRef<HTMLDivElement>(null);
    const [draft, setDraft] = useState(defaultValue);
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);
    const [focus, setFocus] = useState(false);
    const sending = useRef(false);
    const alive = useRef(true);
    const material = useGlassMaterial();
    usePress(shell, { passive: true, materialOnly: true, grow: .02, stretch: .08, lean: 3,
      disabled: disabled || material.opaque || material.motion === 'still', viscosity: material.viscosity });
    const content = value ?? draft;
    const latest = useRef(content);
    latest.current = content;
    const expanded = focus || !!content || !!attachments || busy;
    const limit = Number.isFinite(lineLimit) ? Math.max(1, Math.trunc(lineLimit)) : 6;
    const ready = !disabled && !readOnly && !busy && (canSend ?? !!content.trim());
    useImperativeHandle(forwardedRef, () => input.current!);
    useEffect(() => {
      alive.current = true;
      return () => { alive.current = false; };
    }, []);

    // The inner textarea changes immediately. Its surrounding box interpolates
    // independently, so the caret and IME stay attached to the live input.
    const fit = () => {
      const node = input.current;
      if (!node) return;
      const scroll = node.scrollTop;
      const line = parseFloat(getComputedStyle(node).lineHeight) || 24;
      node.style.height = '0px';
      const natural = node.scrollHeight;
      const height = Math.min(Math.max(line, natural), line * limit);
      node.style.height = height + 'px';
      node.style.overflowY = natural > height ? 'auto' : 'hidden';
      node.parentElement!.style.height = height + 'px';
      if (node.selectionEnd === node.value.length) node.scrollTop = node.scrollHeight;
      else node.scrollTop = scroll;
    };
    layout(fit, [content, expanded, limit]);
    layout(() => {
      const root = shell.current!;
      let width = root.clientWidth;
      const resize = () => {
        if (root.clientWidth === width) return;
        width = root.clientWidth;
        fit();
      };
      const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
      observer?.observe(root);
      window.addEventListener('resize', resize);
      document.fonts?.addEventListener?.('loadingdone', fit);
      return () => {
        observer?.disconnect();
        window.removeEventListener('resize', resize);
        document.fonts?.removeEventListener?.('loadingdone', fit);
      };
    }, [limit]);

    const change = (next: string) => {
      if (value === undefined) setDraft(next);
      setFailed(false);
      onChange?.(next);
    };
    const send = async () => {
      if (!ready || sending.current) return;
      sending.current = true;
      const text = content;
      setFailed(false);
      try {
        const result = onSend(text);
        if (typeof result === 'object' && result != null && typeof result.then === 'function') setBusy(true);
        const accepted = await result;
        if (alive.current && accepted !== false && latest.current === text) change('');
      } catch (error) {
        if (alive.current) { setFailed(true); onSendError?.(error); }
      } finally {
        sending.current = false;
        if (alive.current) setBusy(false);
      }
    };

    return (
      <GlassEffect ref={shell} interactive={false} shape="rounded" radius={28} dir={dir} className={['lg-composer',className].filter(Boolean).join(' ')}
        data-size={size}
        data-expanded={expanded || undefined} data-leading={leading ? '' : undefined} data-trailing={trailing ? '' : undefined}
        data-lg-still={material.motion === 'still' || undefined} aria-busy={busy || undefined}
        style={accentColor ? ({ ...style, '--lg-accent': accentColor } as React.CSSProperties) : style}
        onFocus={() => setFocus(true)}
        onBlur={event => {
          if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) setFocus(false);
        }}>
        {attachments && <div className="lg-composer__attachments">{attachments}</div>}
        <div className="lg-composer__field">
          <textarea {...field} ref={input} dir={dir ?? 'auto'} rows={1} readOnly={readOnly} disabled={disabled}
            value={content} placeholder={placeholder} aria-label={field['aria-label'] ?? placeholder}
            onChange={event => change(event.currentTarget.value)}
            onKeyDown={event => {
              onKeyDown?.(event);
              if (event.key !== 'Enter' || event.defaultPrevented || event.shiftKey || event.altKey ||
                  event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
              if (!(event.ctrlKey || event.metaKey || (submitOnEnter ?? !matchMedia('(pointer: coarse)').matches))) return;
              event.preventDefault();
              void send();
            }} />
        </div>
        <div className="lg-composer__actions" onMouseDown={e => {
          // Safari blurs a textarea before dispatching a toolbar button click.
          // Preserve the draft selection and don't collapse the row mid-click.
          if (e.target instanceof Element && e.target.closest('button')) e.preventDefault();
        }}>
          {leading}
          <div className="lg-composer__tools" aria-hidden={!expanded || undefined}>{tools}</div>
          <div className="lg-composer__tail">{trailing}</div>
          <button type="button" className="lg-composer__send" aria-label={sendLabel}
            disabled={!ready} onPointerDown={e => { if (e.pointerType !== 'touch') e.preventDefault(); }} onClick={() => void send()}>
            {busy ? <span className="lg-composer__progress" /> : sendIcon}
          </button>
        </div>
        {failed && <small role="alert" className="lg-composer__error">Message not sent. Your draft is saved here.</small>}
      </GlassEffect>
    );
  },
);
