import { PACKAGE_VERSION, REPOSITORY, SITE_URL } from './site';

export const QUICK_START = `'use client';

import { useState } from 'react';
import { GlassSwitch, GlassButton } from '@xd-mohamed/liquid-glass';
import '@xd-mohamed/liquid-glass/styles.css';

export default function Settings() {
  const [enabled, setEnabled] = useState(true);
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <GlassSwitch label="Notifications" checked={enabled} onChange={setEnabled} />
      <GlassButton material="tinted" className="bg-blue-600 text-white">Save</GlassButton>
    </div>
  );
}`;

export interface ComponentGroup {
  title: string;
  items: { name: string; description: string; props: string }[];
}

export const COMPONENT_GROUPS: ComponentGroup[] = [
  {
    title: 'Buttons & Actions',
    items: [
      { name: 'GlassButton', description: 'Clear or tinted WebGL2 glass button with pull and spring settle.', props: 'size, material, tint, pull, icon, iconPosition, asChild' },
      { name: 'GlassActionButton', description: 'Async morphing droplet action button with pending and success states.', props: 'onAction, pendingLabel, successLabel, errorLabel, resetKey, resetAfter, sweep' },
      { name: 'GlassButtonGroup', description: 'Nested glass toolbar button groups with reveal-on-hover labels.', props: 'material, size, orientation, disabled, loop, tempo; Item: reveal' },
      { name: 'GlassSlideToConfirm', description: 'Draggable confirmation slider with rubber-banding and spring reset.', props: 'onConfirm, successLabel, resetAfter, fill, mirror, size' },
    ],
  },
  {
    title: 'Navigation & Bars',
    items: [
      { name: 'GlassTabBar', description: 'Heavy liquid floating tab bar with draggable GlassLens and detached morphing Search droplet.', props: 'items, value, onValueChange, label, mode, searchLabel, searchActive, onSearch, collapseOnScroll' },
      { name: 'GlassToolbar', description: 'Floating glass toolbar with grouped actions, title/subtitle, and spacer.', props: 'items, aria-label' },
      { name: 'GlassSidebar', description: 'Collapsible responsive sidebar with groups, menus, and Cmd/Ctrl+B shortcut.', props: 'defaultOpen, open, onOpenChange, shortcut, breakpoint, collapsible' },
    ],
  },
  {
    title: 'Tabs & Counters',
    items: [
      { name: 'GlassTabs', description: 'Sliding WebGL2 lens segmented tabs.', props: 'options, value, onValueChange, size, orientation, highlightClassName' },
      { name: 'GlassCounter', description: 'Smooth rolling digit drum counter.', props: 'value, locales' },
      { name: 'GlassLens', description: 'Low-level sliding lens primitive for custom radiogroup or tablist hosts.', props: 'value, orientation, disabled' },
    ],
  },
  {
    title: 'Form Controls',
    items: [
      { name: 'GlassCheckbox', description: 'Optical canvas checkbox with spring-animated glass cap.', props: 'shape, checked, onChange, label, color, size' },
      { name: 'GlassSwitch', description: 'Optical toggle switch with lifted refracting lens knob.', props: 'checked, onChange, label, description, color, size' },
      { name: 'GlassSlider', description: 'Optical range slider with magnified lens thumb and icons.', props: 'value, onChange, min, max, step, startIcon, endIcon, color, size' },
      { name: 'GlassSelect', description: 'Morphing glass select menu.', props: 'label, options, value, onValueChange, placeholder' },
      { name: 'GlassInput', description: 'Validated glass text input paired with GlassInputError.', props: 'size, type, value, onValueChange, clearable, start' },
      { name: 'GlassSearch', description: 'Multi-layer command search with droplet chips.', props: 'label, layers, onAction, limit' },
      { name: 'GlassComposer', description: 'Multiline message composer with attachments and tools.', props: 'onSend, value, onChange, leading, trailing, tools, attachments, lineLimit' },
    ],
  },
  {
    title: 'Overlays & Menus',
    items: [
      { name: 'GlassDialog', description: 'Glass modal dialog with alert and confirm controllers.', props: 'Trigger, Content, Title, Description, Footer, Close' },
      { name: 'GlassPopover', description: 'Anchored popover unfolding from its trigger.', props: 'Trigger, Content, Title, Description, Close' },
      { name: 'GlassMenu', description: 'Morphing pull-down menu with submenus, checkboxes, and radios.', props: 'Trigger, Content, Item, CheckboxItem, RadioGroup, Sub*' },
      { name: 'GlassDropdownMenu', description: 'Trigger-centered unfolding dropdown menu.', props: 'over, Trigger, Content, Item, Separator' },
      { name: 'GlassContextMenu', description: 'Right-click / long-press glass menu.', props: 'items, aria-label, disabled, onOpenChange' },
      { name: 'GlassSheet', description: 'Draggable bottom sheet with detents.', props: 'open, onClose, detents, selection, onDetentChange, container' },
      { name: 'GlassToaster', description: 'Stacking toast notifications driven by createToaster().', props: 'toaster, side, align, expanded, offset' },
      { name: 'GlassAccordion', description: 'Morphing pill/tile accordion with directional controls.', props: 'variant, bounce, List, Item, Trigger, Content, Previous, Next, Close' },
    ],
  },
  {
    title: 'Cards, Lists & Status',
    items: [
      { name: 'GlassCard', description: 'Live or static WebGL2 refracting card.', props: 'material, live, tint, blur, swell' },
      { name: 'GlassBadge', description: 'Animated translucent corner badge pill.', props: 'dotColor, speed, tint, className' },
      { name: 'GlassSwipeList', description: 'Swipe-to-dismiss rows with 5 exit animations (liquid, particles, slide, scale, fold).', props: 'items, actions, exitAnimation, onAction, renderLeading' },
      { name: 'GlassThinkingOrbs', description: 'Animated canvas orbs across 9 states.', props: 'state, size, color, speed, label, shimmer, paused' },
      { name: 'GlassProgress', description: 'Determinate or indeterminate progress bar.', props: 'value, max' },
      { name: 'GlassSpinner', description: 'Activity indicator spinner.', props: 'size' },
    ],
  },
  {
    title: 'Media & Pickers',
    items: [
      { name: 'GlassCarousel', description: 'Draggable glass carousel with play toggle, indicators, and bend optics.', props: 'interval, defaultPage, slideSize, height, orientation' },
      { name: 'GlassDateReel', description: 'Flickable multi-column glass date/time wheel.', props: 'controller, defaultValue, minuteStep, onValueChange' },
    ],
  },
];

export const PERFORMANCE = {
  points: [
    'Shared offscreen WebGL2 context renders SDF refraction, dispersion, and rim lighting across mounted GlassLayer surfaces.',
    'React and React DOM are peer dependencies; interactive primitives use @ui-sdk/core and @ui-sdk/react.',
    'Automatic webglcontextlost/webglcontextrestored recovery keeps the shared engine resilient across resets.',
    'DPR capped at <= 2 with IntersectionObserver, document.hidden, and prefers-reduced-motion pausing.',
    'Direct leaf CSS imports ensure Next.js Turbopack, Vite, and Webpack preserve every glass style cleanly.',
  ],
  tips: [
    'Mount heavy animated demos selectively (one category/panel at a time).',
    'Avoid nesting WebGL2 GlassCard elements inside other WebGL2 GlassCard elements.',
    'Call setGlassQuality(\'auto\' | \'high\' | \'low\') and setGlassTempo(\'default\' | \'quick\') to tune runtime behavior.',
  ],
};

export const FAQS = [
  { question: 'What is Liquid Glass for React?', answer: '@xd-mohamed/liquid-glass v5.0.0 is a standalone React and Next.js component library with one canonical Glass* component per UI type, powered by a shared WebGL2 refraction engine with cross-browser fallbacks.' },
  { question: 'How do I install and configure it?', answer: 'Run npm i git+https://github.com/xD-Mohamed/Liquid-Glass.git and import @xd-mohamed/liquid-glass/styles.css once at your app root. Works with Next.js Turbopack, Vite, Webpack, and React 17–19.' },
  { question: 'Does it work across Chrome, Safari, Firefox, and Android?', answer: 'Yes. The shared WebGL2 engine runs across modern engines while SVG backdrop-filter displacement is gated safely so Safari and Firefox render clean frosted glass without broken filters.' },
  { question: 'Where is the AI coding assistant reference?', answer: 'See llms.txt at the package root and docs/AI-GUIDE.md for canonical imports, copy-paste TSX examples, prop tables, and golden rules.' },
];

export const DOC_MARKDOWN = `# Liquid Glass for React v${PACKAGE_VERSION}

> Universal Liquid Glass UI library for React & Next.js by xD-Mohamed. One canonical Glass* component per UI type. MIT licensed.

- Repository: ${REPOSITORY}
- AI quick index: ${REPOSITORY}/blob/main/llms.txt
- AI developer guide: ${REPOSITORY}/blob/main/docs/AI-GUIDE.md

## Install
\`\`\`bash
npm i git+https://github.com/xD-Mohamed/Liquid-Glass.git
\`\`\`

## Quick Start
\`\`\`tsx
${QUICK_START}
\`\`\`

## Components
${COMPONENT_GROUPS.map((g) => `### ${g.title}\n${g.items.map((i) => `- \`${i.name}\`: ${i.description} (props: \`${i.props}\`)`).join('\n')}`).join('\n\n')}

## Performance
${PERFORMANCE.points.map((p) => `- ${p}`).join('\n')}
`;

export const LLMS_TXT = `# Liquid Glass for React v${PACKAGE_VERSION}

> One canonical Glass* component per UI type for React 17–19 and Next.js. Shared WebGL2 refraction engine, spring physics, heavy liquid GlassTabBar with detached Search droplet, and cross-browser support.

Install: \`npm i git+https://github.com/xD-Mohamed/Liquid-Glass.git\`
Stylesheet: \`import '@xd-mohamed/liquid-glass/styles.css';\`

## Links
- Full documentation: ${SITE_URL}/docs
- AI Developer Guide: ${REPOSITORY}/blob/main/docs/AI-GUIDE.md
- Root llms.txt: ${REPOSITORY}/blob/main/llms.txt
- Source: ${REPOSITORY}
`;
