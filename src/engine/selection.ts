/**
 * Holding or dragging a control must never select text. iOS starts a
 * selection from a long press and happily extends it into a neighbouring
 * label, so while a gesture that began on `el` is down, any new selection is
 * cancelled and a stray one is cleared. Returns a cleanup function.
 */
export function guardSelection(el: HTMLElement): () => void {
  let held = false;
  const block = (event: Event) => {
    if (held) event.preventDefault();
  };
  const clear = () => {
    const selection = window.getSelection?.();
    if (selection && !selection.isCollapsed) selection.removeAllRanges();
  };
  const down = (event: PointerEvent) => {
    if (held || !event.isPrimary || event.button !== 0) return;
    held = true;
    clear();
    document.addEventListener('selectstart', block, true);
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', up, true);
    window.addEventListener('blur', up);
  };
  const up = () => {
    if (!held) return;
    held = false;
    clear();
    document.removeEventListener('selectstart', block, true);
    window.removeEventListener('pointerup', up, true);
    window.removeEventListener('pointercancel', up, true);
    window.removeEventListener('blur', up);
  };
  el.addEventListener('pointerdown', down, true);
  return () => {
    up();
    el.removeEventListener('pointerdown', down, true);
  };
}
