import { regions, type GlassEffectTransition, type Member } from './geometry';
import { arrange, type Surface } from './motion';

type Settings = {
  spacing: number;
  transition: GlassEffectTransition;
  radius: number;
  still: boolean;
  interactive: boolean;
};

const itemSelector = '[data-lg-effect-item]';
const scope = '[data-lg-effect-container]';
const keys = new WeakMap<HTMLElement, string>();
let counter = 0;
const keyOf = (node: HTMLElement) =>
  node.dataset.lgEffectId == null ? keys.get(node)! : 'id:' + node.dataset.lgEffectId;

const positions = /^(?:transform|translate|scale|rotate|margin|padding|gap|rowGap|columnGap|inset|top|right|bottom|left|flex|width|height|grid)/;

/** React owns the controls. Measure in one read pass, then update only the
 * material layer. Frames are requested for live geometry animations only. */
export function observe(
  layer: HTMLElement,
  settings: Settings,
  surfaces: { current: Surface[] },
  commit: (next: Surface[]) => void,
) {
  const root = layer.parentElement!;
  const { spacing, transition, radius, still } = settings;
  const items = new Set<HTMLElement>();
  let frame = 0;
  let first = surfaces.current.length === 0;
  const direct = () => still || document.hidden;
  const measure = (tracking = false) => {
    const base = layer.getBoundingClientRect();
    const sx = base.width / layer.offsetWidth || 1;
    const sy = base.height / layer.offsetHeight || 1;
    const bounds: Member[] = [];
    for (const node of items) {
      const r = node.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const data = node.dataset;
      bounds.push({
        x: (r.left - base.left) / sx, y: (r.top - base.top) / sy,
        w: r.width / sx, h: r.height / sy,
        id: keyOf(node),
        union: data.lgUnionId,
        transition: (data.lgTransition as GlassEffectTransition) || transition,
      });
    }
    const old = surfaces.current;
    const next = arrange(old, regions(bounds, spacing, radius), spacing, tracking || first || direct());
    first = false;
    if (next.length !== old.length || next.some((s, i) => old[i] !== s)) commit(next);
  };

  const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(() => measure(!!frame)) : null;
  resize?.observe(root);
  const collect = () => {
    const current = new Set([...root.querySelectorAll<HTMLElement>(itemSelector)]
      .filter(element => element.closest(scope) === root));
    for (const item of items) {
      if (current.has(item)) continue;
      resize?.unobserve(item);
      items.delete(item);
    }
    for (const item of current) if (!items.has(item)) {
      items.add(item);
      if (!keys.has(item)) keys.set(item, 'node:' + ++counter);
      resize?.observe(item);
    }
  };
  const geometryTarget = (element: Element) =>
    !layer.contains(element) && !element.classList.contains('lg-effect-face') && element.closest(scope) === root &&
    (items.has(element as HTMLElement) || !!element.querySelector(itemSelector));

  // Foreground and material are siblings. Pass the measured tone to each
  // corresponding control, even if different groups cover light/dark areas.
  const tones = () => {
    const ink = new Map<string, string>();
    const hosts = layer.querySelectorAll<HTMLElement>('.lg-effect');
    hosts.forEach((host, i) => {
      const tone = host.hasAttribute('data-lg-opaque') ? 'opaque' : host.dataset.lgBackdrop;
      if (tone) for (const id of surfaces.current[i]?.ids ?? []) ink.set(id, tone);
    });
    for (const item of items) {
      const tone = ink.get(keyOf(item));
      if (tone) item.dataset.lgItemTone = tone;
      else delete item.dataset.lgItemTone;
    }
  };
  const change = typeof MutationObserver === 'function' ? new MutationObserver(entries => {
    if (entries.some(({ type, attributeName }) => type === 'childList' ||
        attributeName === 'data-lg-backdrop' || attributeName === 'data-lg-opaque')) tones();
    if (!entries.some(({ target, type }) => !layer.contains(target) &&
        (type === 'childList' || (target instanceof Element && geometryTarget(target))))) return;
    if (entries.some(entry => entry.type === 'childList')) collect();
    measure(!!frame);
  }) : null;
  change?.observe(root, {
    childList: true, subtree: true, attributes: true,
    attributeFilter: ['class', 'style', 'hidden', 'data-lg-effect-id', 'data-lg-union-id', 'data-lg-transition',
      'data-lg-backdrop', 'data-lg-opaque'],
  });
  const motion = new Set<Animation>();
  function tick() {
    frame = 0;
    for (const animation of motion) if (animation.playState !== 'running') motion.delete(animation);
    measure(true);
    if (motion.size) frame = requestAnimationFrame(tick);
  }
  function track(event: Event) {
    const node = event.target;
    if (!(node instanceof Element) || !geometryTarget(node) || !node.getAnimations) return;
    for (const animation of node.getAnimations()) {
      const effect = animation.effect as KeyframeEffect | null;
      if (effect?.getKeyframes?.().some(key => Object.keys(key).some(prop => positions.test(prop)))) {
        motion.add(animation);
      }
    }
    if (motion.size && !frame) frame = requestAnimationFrame(tick);
  }
  const update = () => measure(true);
  root.addEventListener('transitionstart', track);
  root.addEventListener('animationstart', track);
  root.addEventListener('scroll', update, true);
  window.addEventListener('resize', update);
  collect();
  measure();
  tones();
  const unbind = settings.interactive ? light(root, layer, settings, items, surfaces) : undefined;

  return () => {
    resize?.disconnect();
    change?.disconnect();
    for (const item of items) delete item.dataset.lgItemTone;
    root.removeEventListener('transitionstart', track);
    root.removeEventListener('animationstart', track);
    root.removeEventListener('scroll', update, true);
    window.removeEventListener('resize', update);
    cancelAnimationFrame(frame);
    unbind?.();
  };
}

// The glass is inert and behind its controls. Project one press into all
// nearby surfaces, including across the seam between two separate unions.
function light(root: HTMLElement, layer: HTMLElement, { spacing, still }: Settings,
  items: Set<HTMLElement>, surfaces: { current: Surface[] }) {
  let pointer: number | undefined;
  let x = 0, y = 0;
  let active: { node: HTMLElement; targets: HTMLElement[]; source: boolean }[] = [];
  function clear() {
    for (const { node, targets } of active) {
      node.removeAttribute('data-pressed');
      node.style.removeProperty('--lg-x');
      node.style.removeProperty('--lg-y');
      for (const target of targets) {
        target.removeAttribute('data-lg-flexing');
        for (const name of ['pull-x', 'pull-y', 'elongate-x', 'elongate-y']) {
          target.style.removeProperty('--lg-' + name);
        }
      }
    }
    active = [];
    pointer = undefined;
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
    window.removeEventListener('blur', clear);
  }
  function up(e: PointerEvent) { if (pointer === e.pointerId) clear(); }
  function move(e: PointerEvent) {
    if (e.pointerId !== pointer) return;
    const boxes = active.map(({node}) => node.getBoundingClientRect());
    const sx = Math.tanh((e.clientX - x) / 56);
    const sy = Math.tanh((e.clientY - y) / 56);
    active.forEach(({ node, targets, source }, i) => {
      const { left, top, width, height } = boxes[i];
      if (!width || !height || (!source && (e.clientX < left - spacing || e.clientX > left + width + spacing ||
          e.clientY < top - spacing || e.clientY > top + height + spacing))) {
        node.removeAttribute('data-pressed');
        for (const target of targets) target.removeAttribute('data-lg-flexing');
        return;
      }
      node.style.setProperty('--lg-x', 100 * (e.clientX - left) / width + '%');
      node.style.setProperty('--lg-y', 100 * (e.clientY - top) / height + '%');
      if (!still) for (const target of targets) {
        target.style.setProperty('--lg-pull-x', sx * 9 + 'px');
        target.style.setProperty('--lg-pull-y', sy * 8 + 'px');
        target.style.setProperty('--lg-elongate-x', String(1.08 + Math.abs(sx) * .16 - Math.abs(sy) * .05));
        target.style.setProperty('--lg-elongate-y', String(1.08 + Math.abs(sy) * .16 - Math.abs(sx) * .05));
        target.toggleAttribute('data-lg-flexing', true);
      }
      node.setAttribute('data-pressed', '');
    });
  }
  function down(e: PointerEvent) {
    if (pointer != null || e.button !== 0 || !(e.target instanceof Element) ||
        e.target.closest(scope) !== root || !e.target.closest(itemSelector) ||
        e.target.closest('[disabled],[aria-disabled="true"]')) return;
    pointer = e.pointerId;
    x = e.clientX;
    y = e.clientY;
    const owner = keyOf(e.target.closest<HTMLElement>(itemSelector)!);
    const base = layer.getBoundingClientRect();
    const sx = base.width / layer.offsetWidth || 1;
    const sy = base.height / layer.offsetHeight || 1;
    const members = new Map([...items].map(item => {
      const box = item.getBoundingClientRect();
      const style = getComputedStyle(item);
      return [keyOf(item), {
        face: item.querySelector<HTMLElement>(':scope > .lg-effect-face'),
        x: (box.left - base.left) / sx + parseFloat(style.paddingLeft) + parseFloat(style.borderLeftWidth),
        y: (box.top - base.top) / sy + parseFloat(style.paddingTop) + parseFloat(style.borderTopWidth),
      }];
    }));
    // Convert the pane centre into each foreground member's coordinates.
    // Keep this origin through the full release so the group never shears.
    active = surfaces.current.flatMap((surface, index) => {
      const pane = layer.children[index] as HTMLElement | undefined;
      const node = pane?.querySelector<HTMLElement>(':scope > .lg-effect');
      if (!pane || !node || surface.exit) return [];
      const targets = [pane];
      for (const id of surface.ids) {
        const member = members.get(id);
        if (!member?.face) continue;
        const { face } = member;
        const cx = surface.x + surface.w / 2 - member.x;
        const cy = surface.y + surface.h / 2 - member.y;
        face.style.transformOrigin = `${cx}px ${cy}px`;
        targets.push(face);
      }
      return [{ node, targets, source: surface.ids.includes(owner) }];
    });
    move(e);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('blur', clear);
  }
  root.addEventListener('pointerdown', down, { passive: true });
  return () => {
    root.removeEventListener('pointerdown', down);
    clear();
  };
}
