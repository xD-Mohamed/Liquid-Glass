'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createDateInputController } from '@ui-sdk/react/date-input';
import { Field, FieldLabel } from '@ui-sdk/react/field';
import {
  GlassAccordion,
  GlassAccordionClose,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionList,
  GlassAccordionNext,
  GlassAccordionPrevious,
  GlassAccordionTrigger,
  GlassActionButton,
  GlassBadge,
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassCard,
  GlassCarousel,
  GlassCarouselControls,
  GlassCarouselIndicators,
  GlassCarouselItem,
  GlassCarouselPlay,
  GlassCarouselSlides,
  GlassCheckbox,
  GlassComposer,
  GlassContextMenu,
  GlassCounter,
  GlassDateReel,
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
  GlassDialogTrigger,
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuSeparator,
  GlassDropdownMenuTrigger,
  GlassInput,
  GlassInputError,
  GlassMenu,
  GlassMenuCheckboxItem,
  GlassMenuContent,
  GlassMenuItem,
  GlassMenuSeparator,
  GlassMenuSub,
  GlassMenuSubContent,
  GlassMenuSubTrigger,
  GlassMenuTrigger,
  GlassPopover,
  GlassPopoverClose,
  GlassPopoverContent,
  GlassPopoverDescription,
  GlassPopoverTitle,
  GlassPopoverTrigger,
  GlassProgress,
  GlassSearch,
  GlassSelect,
  GlassSheet,
  GlassSidebar,
  GlassSidebarContent,
  GlassSidebarGroup,
  GlassSidebarGroupContent,
  GlassSidebarGroupLabel,
  GlassSidebarInset,
  GlassSidebarMenu,
  GlassSidebarMenuButton,
  GlassSidebarMenuItem,
  GlassSidebarProvider,
  GlassSidebarTrigger,
  GlassSlideToConfirm,
  GlassSlider,
  GlassSpinner,
  GlassSwipeList,
  GlassSwitch,
  GlassTabBar,
  GlassTabs,
  GlassThinkingOrbs,
  GlassToaster,
  GlassToolbar,
  GlassToolbarTitle,
  createToaster,
  followGlass,
  setGlassTempo,
  type GlassSearchLayer,
  type GlassSwipeListExitAnimation,
  type GlassSwipeListId,
  type GlassTabBarItem,
  type GlassTabBarMode,
  type GlassTabBarSize,
  type ThinkingOrbState,
} from '../../../src';
import { Icon } from './Icon';
import './kit.css';

const CATEGORIES = [
  'Buttons & Tabs',
  'Navigation',
  'Controls',
  'Overlays & Menus',
  'Cards & Motion',
  'Media & Pickers',
] as const;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const pad = (n: number) => String(n).padStart(2, '0');
const isoAt = (daysFromNow: number, hour = 9) => {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(hour, 0, 0, 0);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

function Tile({
  title,
  hint,
  wide,
  clip,
  children,
}: {
  title: string;
  hint?: string;
  wide?: boolean;
  clip?: boolean;
  children: React.ReactNode;
}) {
  return (
    <article className={`kit-tile${wide ? ' kit-tile--wide' : ''}${clip ? ' kit-tile--clip' : ''}`}>
      <header className="kit-tile-head">
        <h3>{title}</h3>
        {hint && <span>{hint}</span>}
      </header>
      {children}
    </article>
  );
}

/* ─── Category 1: Buttons & Tabs ─────────────────────────────────────────── */
function ButtonsAndTabs() {
  const [range, setRange] = useState<'day' | 'week' | 'month' | 'year' | 'q1' | 'q2' | 'q3' | 'q4'>('week');
  const [tabsSize, setTabsSize] = useState<'sm' | 'md' | 'lg'>('sm');
  const [manyTabs, setManyTabs] = useState(false);
  const [actionRun, setActionRun] = useState(0);
  const [confirmed, setConfirmed] = useState(0);
  const [slideSize, setSlideSize] = useState<'md' | 'lg' | 'xl'>('lg');
  const [slideFill, setSlideFill] = useState(true);
  const [lastGroup, setLastGroup] = useState('Archive');
  const distance: Record<string, number> = { day: 8.4, week: 52.1, month: 214, year: 2480, q1: 610, q2: 720, q3: 540, q4: 610 };
  const tabOptions = manyTabs
    ? [
        { value: 'day' as const, label: 'Day' },
        { value: 'week' as const, label: 'Week' },
        { value: 'month' as const, label: 'Month' },
        { value: 'year' as const, label: 'Year' },
        { value: 'q1' as const, label: 'Q1' },
        { value: 'q2' as const, label: 'Q2' },
        { value: 'q3' as const, label: 'Q3' },
        { value: 'q4' as const, label: 'Q4' },
      ]
    : [
        { value: 'day' as const, label: 'Day' },
        { value: 'week' as const, label: 'Week' },
        { value: 'month' as const, label: 'Month' },
        { value: 'year' as const, label: 'Year' },
      ];

  return (
    <div className="kit-panel" role="tabpanel" aria-label="Buttons & Tabs">
      <Tile title="Buttons" hint="clear · tinted · sizes">
        <div className="kit-demo-row">
          <GlassButton size="md">Clear</GlassButton>
          <GlassButton size="md" material="tinted" className="bg-blue-600 text-white">Save</GlassButton>
          <GlassButton size="md" material="tinted" className="bg-rose-600 text-white">Delete</GlassButton>
          <GlassButton size="md" material="tinted" className="bg-emerald-600 text-white" pull={false}>Fixed</GlassButton>
        </div>
      </Tile>

      <Tile title="Action Button" hint="morphing droplet">
        <div className="kit-demo-col">
          <GlassActionButton
            resetKey={actionRun}
            size="md"
            material="tinted"
            className="bg-[#0a6cff] text-white"
            pendingLabel="Deploying"
            successLabel="Deployed"
            onAction={() => wait(900)}
          >
            Deploy build
          </GlassActionButton>
          <button type="button" className="kit-subtle-btn" onClick={() => setActionRun((n) => n + 1)}>
            Reset action
          </button>
        </div>
      </Tile>

      <Tile title="Button Group" hint={`last: ${lastGroup}`}>
        <div className="kit-demo-area">
          <GlassButtonGroup aria-label="Message actions">
            <GlassButtonGroup material="clear">
              <GlassButtonGroupItem reveal="Back" onClick={() => setLastGroup('Back')}>
                <Icon name="undo" />
              </GlassButtonGroupItem>
            </GlassButtonGroup>
            <GlassButtonGroup material="clear">
              <GlassButtonGroupItem reveal="Save" onClick={() => setLastGroup('Save')}>
                <Icon name="heart" />
              </GlassButtonGroupItem>
              <GlassButtonGroupItem reveal="Star" onClick={() => setLastGroup('Star')}>
                <Icon name="star" />
              </GlassButtonGroupItem>
            </GlassButtonGroup>
            <GlassButtonGroup material="clear">
              <GlassButtonGroupItem reveal="Trash" onClick={() => setLastGroup('Trash')}>
                <Icon name="trash" />
              </GlassButtonGroupItem>
            </GlassButtonGroup>
          </GlassButtonGroup>
        </div>
      </Tile>

      <Tile title="Tabs & Counter" hint={`${tabOptions.length} options`}>
        <div className="kit-demo-col">
          <div className="kit-demo-row">
            {(['sm', 'md', 'lg'] as const).map((sz) => (
              <button key={sz} type="button" className="kit-subtle-btn" aria-pressed={tabsSize === sz} onClick={() => setTabsSize(sz)}>
                {sz}
              </button>
            ))}
            <button type="button" className="kit-subtle-btn" aria-pressed={manyTabs} onClick={() => setManyTabs((m) => !m)}>
              {manyTabs ? '4 tabs' : '8 tabs'}
            </button>
          </div>
          <div style={{ fontSize: 34, fontWeight: 650, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums' }}>
            <GlassCounter value={distance[range]} locales="en-US" />
            <span style={{ fontSize: 16, opacity: 0.65, marginLeft: 4 }}>km</span>
          </div>
          <GlassTabs
            aria-label="Distance range"
            size={tabsSize}
            highlightClassName="bg-white/90 dark:bg-white/20"
            value={range}
            onValueChange={setRange}
            options={tabOptions}
          />
        </div>
      </Tile>

      <Tile title="Badge" hint="corner pill">
        <div className="kit-demo-area">
          <div className="kit-badge-card">
            <h4>Liquid Glass</h4>
            <p>Refracting surfaces, fluid spring motion, and adaptive navigation bars.</p>
            <GlassBadge className="absolute -top-2.5 -right-2.5 bg-orange-600">New</GlassBadge>
          </div>
        </div>
      </Tile>

      <Tile title="Slide to Confirm" hint={`confirmed: ${confirmed}`}>
        <div className="kit-demo-col">
          <div className="kit-demo-row">
            {(['md', 'lg', 'xl'] as const).map((sz) => (
              <button key={sz} type="button" className="kit-subtle-btn" aria-pressed={slideSize === sz} onClick={() => setSlideSize(sz)}>
                {sz}
              </button>
            ))}
            <button type="button" className="kit-subtle-btn" aria-pressed={slideFill} onClick={() => setSlideFill((f) => !f)}>
              {slideFill ? 'Filled' : 'Bare'}
            </button>
          </div>
          <div className="kit-refract-band">
            <div style={{ width: 'min(320px, 100%)' }}>
              <GlassSlideToConfirm
                size={slideSize}
                fill={slideFill}
                mirror
                hint
                pendingLabel="Sending"
                fillClassName="bg-emerald-600 text-white"
                successLabel="Confirmed"
                resetAfter={2600}
                onConfirm={async () => {
                  await wait(1200);
                  setConfirmed((n) => n + 1);
                }}
              >
                Slide to confirm
              </GlassSlideToConfirm>
            </div>
          </div>
        </div>
      </Tile>
    </div>
  );
}

/* ─── Category 2: Navigation ─────────────────────────────────────────────── */
const EXTRA_TABS: readonly GlassTabBarItem[] = [
  { value: 'inbox', label: 'Inbox', icon: <Icon name="file" />, badge: 2 },
  { value: 'studio', label: 'Studio', icon: <Icon name="layers" /> },
  { value: 'stars', label: 'Stars', icon: <Icon name="star" /> },
  { value: 'alerts', label: 'Alerts', icon: <Icon name="sun" /> },
];

const ACCENT_SWATCHES = [
  { label: 'Blue', value: '#007aff' },
  { label: 'Emerald', value: '#10b981' },
  { label: 'Violet', value: '#8b5cf6' },
  { label: 'Red', value: '#ff3b30' },
] as const;

const BASE_TABS: readonly GlassTabBarItem[] = [
  { value: 'home', label: 'Home', icon: <Icon name="sun" /> },
  { value: 'explore', label: 'Explore', icon: <Icon name="color" /> },
  { value: 'saved', label: 'Saved', icon: <Icon name="heart" />, badge: 3 },
];

function NavigationCategory() {
  const [tab, setTab] = useState('home');
  const [tabMode, setTabMode] = useState<'both' | 'icon' | 'text'>('both');
  const [tabSize, setTabSize] = useState<GlassTabBarSize>('md');
  const [accent, setAccent] = useState<string>('#007aff');
  const [showSearch, setShowSearch] = useState(true);
  const [searchActive, setSearchActive] = useState(false);
  const [extraCount, setExtraCount] = useState(0);
  const [toolbarBold, setToolbarBold] = useState(false);
  const [toolbarSize, setToolbarSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [toolbarMany, setToolbarMany] = useState(false);
  const [toolbarLog, setToolbarLog] = useState('grouped actions');
  const [sideActive, setSideActive] = useState('Inbox');

  const items = [...BASE_TABS, ...EXTRA_TABS.slice(0, extraCount)];

  const removeTab = () => {
    if (extraCount === 0) return;
    const nextCount = extraCount - 1;
    const nextItems = [...BASE_TABS, ...EXTRA_TABS.slice(0, nextCount)];
    if (!nextItems.some((it) => it.value === tab)) setTab(nextItems[nextItems.length - 1].value);
    setExtraCount(nextCount);
  };

  return (
    <div className="kit-panel" role="tabpanel" aria-label="Navigation">
      <Tile title="Tab Bar" hint={`active: ${searchActive ? 'search' : tab} · ${items.length} tabs`} wide>
        <div className="kit-demo-col">
          <div className="kit-demo-row">
            {(['both', 'icon', 'text'] as GlassTabBarMode[]).map((m) => (
              <button key={m} type="button" className="kit-subtle-btn" aria-pressed={tabMode === m} onClick={() => setTabMode(m)}>
                {m}
              </button>
            ))}
            {(['sm', 'md', 'lg'] as GlassTabBarSize[]).map((sz) => (
              <button key={sz} type="button" className="kit-subtle-btn" aria-pressed={tabSize === sz} onClick={() => setTabSize(sz)}>
                {sz}
              </button>
            ))}
            <button
              type="button"
              className="kit-subtle-btn"
              aria-pressed={showSearch}
              onClick={() => {
                setShowSearch((s) => !s);
                setSearchActive(false);
              }}
            >
              Search: {showSearch ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              className="kit-subtle-btn"
              disabled={extraCount >= EXTRA_TABS.length}
              onClick={() => setExtraCount((c) => Math.min(EXTRA_TABS.length, c + 1))}
            >
              + Tab
            </button>
            <button type="button" className="kit-subtle-btn" disabled={extraCount === 0} onClick={removeTab}>
              - Tab
            </button>
          </div>
          <div className="kit-demo-row" role="group" aria-label="Tab accent color">
            {ACCENT_SWATCHES.map((sw) => (
              <button
                key={sw.value}
                type="button"
                aria-label={`${sw.label} accent`}
                aria-pressed={accent === sw.value}
                onClick={() => setAccent(sw.value)}
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 999,
                  border: accent === sw.value ? '2px solid #ffffff' : '1px solid rgb(255 255 255 / 0.35)',
                  background: sw.value,
                  cursor: 'pointer',
                  boxShadow: accent === sw.value ? `0 0 0 2px ${sw.value}` : 'none',
                }}
              />
            ))}
          </div>

          <div className="kit-refract-band">
            <GlassTabBar
              inline
              size={tabSize}
              activeColor={accent}
              label="App navigation"
              items={items}
              value={tab}
              onValueChange={(next) => {
                setTab(next);
                setSearchActive(false);
              }}
              mode={tabMode}
              searchLabel={showSearch ? 'Search' : undefined}
              searchActive={searchActive}
              onSearch={() => setSearchActive((a) => !a)}
            />
          </div>
          <p className="kit-note">
            {searchActive ? 'Search selected — click or drag back to any tab.' : 'Hold and drag across tabs or Search to bend them through the crystal lens.'}
          </p>
        </div>
      </Tile>

      <Tile title="Toolbar" hint={toolbarBold ? 'bold active' : toolbarLog} wide>
        <div className="kit-demo-col">
          <div className="kit-demo-row">
            {(['sm', 'md', 'lg'] as const).map((sz) => (
              <button key={sz} type="button" className="kit-subtle-btn" aria-pressed={toolbarSize === sz} onClick={() => setToolbarSize(sz)}>
                {sz}
              </button>
            ))}
            <button type="button" className="kit-subtle-btn" aria-pressed={toolbarMany} onClick={() => setToolbarMany((m) => !m)}>
              {toolbarMany ? 'Compact' : 'Many actions'}
            </button>
          </div>
          <div className="kit-glisse-pad" style={{ width: '100%' }}>
            <div className="kit-refract-band">
              <GlassToolbar
                aria-label="Document toolbar"
                size={toolbarSize}
                accentColor={accent}
                style={{ width: '100%', maxWidth: '100%' }}
                items={[
                  [
                    { label: 'Back', icon: <Icon name="undo" />, onSelect: () => setToolbarLog('Back pressed') },
                    { label: 'Redo', icon: <Icon name="redo" />, onSelect: () => setToolbarLog('Redo pressed') },
                  ],
                  <GlassToolbarTitle key="t" title="Projects" subtitle="12 items" />,
                  'spacer',
                  toolbarMany
                    ? [
                        { label: 'Bold', pressed: toolbarBold, onSelect: () => setToolbarBold((b) => !b) },
                        { label: 'Star', onSelect: () => setToolbarLog('Starred') },
                        { label: 'Save', onSelect: () => setToolbarLog('Saved') },
                        { label: 'Export', onSelect: () => setToolbarLog('Exported') },
                        { label: 'Copy', onSelect: () => setToolbarLog('Copied') },
                        { label: 'Share', onSelect: () => setToolbarLog('Shared') },
                      ]
                    : [
                        { label: 'Bold', pressed: toolbarBold, onSelect: () => setToolbarBold((b) => !b) },
                        { label: 'Share', onSelect: () => setToolbarLog('Shared') },
                      ],
                ]}
              />
            </div>
          </div>
        </div>
      </Tile>

      <Tile title="Sidebar" hint={`active: ${sideActive}`} wide clip>
        <div className="kit-glisse-frame">
          <GlassSidebarProvider defaultOpen breakpoint={520} style={{ minHeight: 240 }}>
            <GlassSidebar collapsible="offcanvas">
              <GlassSidebarContent>
                <GlassSidebarGroup>
                  <GlassSidebarGroupLabel>Workspace</GlassSidebarGroupLabel>
                  <GlassSidebarGroupContent>
                    <GlassSidebarMenu>
                      {['Inbox', 'Drafts', 'Optics', 'Archive'].map((label) => (
                        <GlassSidebarMenuItem key={label}>
                          <GlassSidebarMenuButton isActive={sideActive === label} onClick={() => setSideActive(label)}>
                            <span>{label}</span>
                          </GlassSidebarMenuButton>
                        </GlassSidebarMenuItem>
                      ))}
                    </GlassSidebarMenu>
                  </GlassSidebarGroupContent>
                </GlassSidebarGroup>
              </GlassSidebarContent>
            </GlassSidebar>
            <GlassSidebarInset style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <GlassSidebarTrigger />
                <strong style={{ fontSize: 15 }}>{sideActive}</strong>
              </div>
              <p className="kit-note" style={{ textAlign: 'left' }}>
                Toggle the sidebar with the glass trigger button or Cmd/Ctrl+B.
              </p>
            </GlassSidebarInset>
          </GlassSidebarProvider>
        </div>
      </Tile>
    </div>
  );
}

/* ─── Category 3: Controls ───────────────────────────────────────────────── */
const searchLayers: GlassSearchLayer[] = [
  {
    value: 'apps',
    label: 'Apps',
    icon: <Icon name="layers" />,
    items: [
      { value: 'calendar', label: 'Calendar' },
      { value: 'notes', label: 'Notes' },
      { value: 'maps', label: 'Maps' },
      { value: 'photos', label: 'Photos' },
    ],
  },
  {
    value: 'docs',
    label: 'Docs',
    icon: <Icon name="file" />,
    items: [
      { value: 'swiftui', label: 'SwiftUI.md', description: 'API map' },
      { value: 'controls', label: 'Controls.md', description: 'Reference' },
      { value: 'guide', label: 'AI-GUIDE.md', description: 'Developer guide' },
    ],
  },
  {
    value: 'people',
    label: 'People',
    icon: <Icon name="star" />,
    items: [
      { value: 'alex', label: 'Alex Rivera', description: 'Optics' },
      { value: 'maya', label: 'Maya Chen', description: 'Shaders' },
      { value: 'sam', label: 'Sam Patel', description: 'Primitives' },
    ],
  },
];

function ControlsCategory() {
  const [checkedA, setCheckedA] = useState(true);
  const [checkedB, setCheckedB] = useState(false);
  const [brightness, setBrightness] = useState(64);
  const [notify, setNotify] = useState(true);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState('');
  const [searchPick, setSearchPick] = useState<string | null>(null);
  const [speed, setSpeed] = useState<string | null>('express');
  const [controlSize, setControlSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [controlAccent, setControlAccent] = useState<string>('#007aff');
  const [draft, setDraft] = useState('');
  const [sentLog, setSentLog] = useState('Send a message');

  return (
    <div className="kit-panel" role="tabpanel" aria-label="Controls">
      <div className="kit-tile kit-tile--wide" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', paddingBlock: 12 }}>
        <div className="kit-demo-row">
          {(['sm', 'md', 'lg'] as const).map((sz) => (
            <button key={sz} type="button" className="kit-subtle-btn" aria-pressed={controlSize === sz} onClick={() => setControlSize(sz)}>
              {sz}
            </button>
          ))}
        </div>
        <div className="kit-demo-row" role="group" aria-label="Control accent color">
          {ACCENT_SWATCHES.map((sw) => (
            <button
              key={sw.value}
              type="button"
              aria-label={`${sw.label} control accent`}
              aria-pressed={controlAccent === sw.value}
              onClick={() => setControlAccent(sw.value)}
              style={{
                width: 22,
                height: 22,
                borderRadius: 999,
                border: controlAccent === sw.value ? '2px solid #ffffff' : '1px solid rgb(255 255 255 / 0.35)',
                background: sw.value,
                cursor: 'pointer',
              }}
            />
          ))}
        </div>
      </div>

      <Tile title="Checkbox" hint="rounded · circle">
        <div className="kit-demo-col" style={{ alignItems: 'flex-start', paddingInline: 8 }}>
          <GlassCheckbox size={controlSize} accentColor={controlAccent} label="Remember this device" checked={checkedA} onChange={setCheckedA} />
          <GlassCheckbox size={controlSize} accentColor={controlAccent} label="Circle option" shape="circle" checked={checkedB} onChange={setCheckedB} />
        </div>
      </Tile>

      <Tile title="Switch" hint={notify ? 'on' : 'off'}>
        <div className="kit-demo-area">
          <GlassSwitch size={controlSize} accentColor={controlAccent} label="Notifications" description="Banners and sounds" checked={notify} onChange={setNotify} />
        </div>
      </Tile>

      <Tile title="Slider" hint={`${brightness}%`}>
        <div className="kit-demo-col">
          <div style={{ width: 'min(320px, 100%)' }}>
            <GlassSlider size={controlSize} accentColor={controlAccent} label="Brightness" value={brightness} onChange={setBrightness} startIcon="moon" endIcon="sun" />
          </div>
          <p className="kit-note">
            Level: <GlassCounter value={brightness} />%
          </p>
        </div>
      </Tile>

      <Tile title="Select" hint={speed ?? 'none'}>
        <div className="kit-demo-area">
          <GlassSelect
            size={controlSize}
            accentColor={controlAccent}
            label="Delivery"
            placeholder="Choose a speed"
            value={speed}
            onValueChange={setSpeed}
            options={[
              { value: 'standard', label: 'Standard' },
              { value: 'express', label: 'Express' },
              { value: 'same-day', label: 'Same day' },
              { value: 'pickup', label: 'Pickup (closed)', disabled: true },
            ]}
          />
        </div>
      </Tile>

      <Tile title="Input" hint={subscribed ? `saved: ${subscribed}` : 'field validation'}>
        <form
          className="kit-form-row"
          onSubmit={(e) => {
            e.preventDefault();
            setSubscribed(email.trim());
          }}
        >
          <div style={{ flex: '1 1 200px', minWidth: 0 }}>
            <Field name="kit-email">
              <FieldLabel className="sr-only">Email</FieldLabel>
              <GlassInput
                size="md"
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onValueChange={(v) => {
                  setEmail(v);
                  setSubscribed('');
                }}
                className="w-full"
              />
              <GlassInputError match="valueMissing">Enter your email address.</GlassInputError>
              <GlassInputError match="typeMismatch">Enter a valid email address.</GlassInputError>
            </Field>
          </div>
          <GlassButton type="submit" size="md" material="tinted" className="bg-[#007AFF] text-white">
            {subscribed ? 'Saved' : 'Join'}
          </GlassButton>
        </form>
      </Tile>

      <Tile title="Search" hint={searchPick ? `picked: ${searchPick}` : 'multi-layer'}>
        <div className="kit-demo-area">
          <GlassSearch
            label="Search"
            placeholder={searchPick ? `Opened ${searchPick}` : 'Search library'}
            layers={searchLayers}
            limit={3}
            className="w-full max-w-xs"
            onAction={(item) => setSearchPick(item.label)}
          />
        </div>
      </Tile>

      <Tile title="Composer" hint={sentLog} wide>
        <div style={{ width: 'min(480px, 100%)', marginInline: 'auto' }}>
          <GlassComposer
            aria-label="Message"
            placeholder="Write a message…"
            value={draft}
            onChange={setDraft}
            onSend={(msg) => {
              setSentLog(`Sent: ${msg.slice(0, 24)}`);
              setDraft('');
            }}
          />
        </div>
      </Tile>
    </div>
  );
}

/* ─── Category 4: Overlays & Menus ───────────────────────────────────────── */
const accordionItems = [
  { value: 'optics', title: 'Optics', text: 'Shared WebGL2 SDF refraction bends nearby pixels with dispersion and specular rims.' },
  { value: 'motion', title: 'Motion', text: 'Underdamped springs settle smoothly on release and respect reduced-motion preferences.' },
  { value: 'themes', title: 'Themes', text: 'Supports both data-theme attributes and Tailwind .dark class selectors automatically.' },
];

function OverlaysAndMenus() {
  const [boardName, setBoardName] = useState('Spring launch');
  const [reminder, setReminder] = useState<string | null>(null);
  const [menuLog, setMenuLog] = useState('Open any menu');
  const [contextLog, setContextLog] = useState('Right-click or hold here');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [autoSync, setAutoSync] = useState(true);
  const [toaster] = useState(() => createToaster());

  useEffect(() => () => void toaster.dismiss(), [toaster]);

  const sendPromise = () => {
    toaster.promise(() => wait(1100), {
      loading: 'Syncing assets…',
      success: { title: 'Synced', description: 'All glass presets updated locally.' },
      error: { title: 'Sync failed', description: 'Try again.' },
    });
  };

  return (
    <div className="kit-panel" role="tabpanel" aria-label="Overlays & Menus">
      <Tile title="Dialog" hint={boardName}>
        <div className="kit-demo-area">
          <GlassDialog>
            <GlassDialogTrigger size="md" icon={<Icon name="pencil" />} iconPosition="start">
              {boardName}
            </GlassDialogTrigger>
            <GlassDialogContent>
              <GlassDialogTitle>Rename Board</GlassDialogTitle>
              <GlassDialogDescription>Changes stay local to this preview.</GlassDialogDescription>
              <form
                method="dialog"
                className="flex flex-col gap-3"
                onSubmit={(e) => {
                  const next = String(new FormData(e.currentTarget).get('name') ?? '').trim();
                  if (next) setBoardName(next);
                }}
              >
                <input
                  name="name"
                  aria-label="Board name"
                  defaultValue={boardName}
                  required
                  className="h-11 rounded-full bg-current/8 px-4 outline-none"
                />
                <GlassDialogFooter>
                  <GlassDialogClose>Cancel</GlassDialogClose>
                  <GlassDialogClose type="submit" variant="solid">Save</GlassDialogClose>
                </GlassDialogFooter>
              </form>
            </GlassDialogContent>
          </GlassDialog>
        </div>
      </Tile>

      <Tile title="Popover" hint={reminder ?? 'unfolds in place'}>
        <div className="kit-demo-area">
          <GlassPopover>
            <GlassPopoverTrigger>{reminder ?? 'Remind me'}</GlassPopoverTrigger>
            <GlassPopoverContent>
              <GlassPopoverTitle>Remind me</GlassPopoverTitle>
              <GlassPopoverDescription>Choose a local reminder label.</GlassPopoverDescription>
              <div className="flex flex-col gap-1.5">
                {['In an hour', 'Tonight at 8', 'Tomorrow morning'].map((label) => (
                  <GlassPopoverClose key={label} className="justify-start px-4" onClick={() => setReminder(label)}>
                    {label}
                  </GlassPopoverClose>
                ))}
              </div>
            </GlassPopoverContent>
          </GlassPopover>
        </div>
      </Tile>

      <Tile title="Menus" hint={menuLog}>
        <div className="kit-demo-row">
          <GlassMenu>
            <GlassMenuTrigger aria-label="More actions">Menu</GlassMenuTrigger>
            <GlassMenuContent align="center">
              <GlassMenuItem onClick={() => setMenuLog('Saved to library')}>Save to library</GlassMenuItem>
              <GlassMenuCheckboxItem value="auto-sync" checked={autoSync} onCheckedChange={setAutoSync}>
                Auto-sync
              </GlassMenuCheckboxItem>
              <GlassMenuSub>
                <GlassMenuSubTrigger>Move to</GlassMenuSubTrigger>
                <GlassMenuSubContent>
                  <GlassMenuItem onClick={() => setMenuLog('Moved to Favorites')}>Favorites</GlassMenuItem>
                  <GlassMenuItem onClick={() => setMenuLog('Moved to Archive')}>Archive</GlassMenuItem>
                </GlassMenuSubContent>
              </GlassMenuSub>
              <GlassMenuSeparator />
              <GlassMenuItem destructive onClick={() => setMenuLog('Deleted item')}>Delete</GlassMenuItem>
            </GlassMenuContent>
          </GlassMenu>

          <GlassDropdownMenu over="center">
            <GlassDropdownMenuTrigger className="h-10 px-4 text-sm">Dropdown</GlassDropdownMenuTrigger>
            <GlassDropdownMenuContent>
              <GlassDropdownMenuItem onClick={() => setMenuLog('Renamed')}>Rename</GlassDropdownMenuItem>
              <GlassDropdownMenuItem onClick={() => setMenuLog('Duplicated')}>Duplicate</GlassDropdownMenuItem>
              <GlassDropdownMenuSeparator />
              <GlassDropdownMenuItem destructive onClick={() => setMenuLog('Removed')}>Remove</GlassDropdownMenuItem>
            </GlassDropdownMenuContent>
          </GlassDropdownMenu>
        </div>
      </Tile>

      <Tile title="Context Menu" hint={contextLog}>
        <div className="kit-glisse-pad kit-demo-col">
          <GlassContextMenu
            aria-label="Canvas options"
            items={[
              { label: 'Duplicate', onSelect: () => setContextLog('Duplicated') },
              { label: 'Inspect', onSelect: () => setContextLog('Inspected') },
              'separator',
              { label: 'Delete', destructive: true, onSelect: () => setContextLog('Deleted') },
            ]}
          >
            <div className="kit-context-zone">{contextLog}</div>
          </GlassContextMenu>
        </div>
      </Tile>

      <Tile title="Sheet" hint="draggable detents">
        <div className="kit-demo-area">
          <GlassButton size="md" onClick={() => setSheetOpen(true)}>
            Open Sheet
          </GlassButton>
          <GlassSheet open={sheetOpen} onClose={() => setSheetOpen(false)} detents={['medium', 'large']} aria-label="Details sheet">
            <div style={{ display: 'grid', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: 20 }}>Details</h3>
                <GlassButton size="sm" onClick={() => setSheetOpen(false)}>Done</GlassButton>
              </div>
              <p style={{ margin: 0, opacity: 0.78 }}>Drag the sheet up for full height, or swipe down to dismiss.</p>
            </div>
          </GlassSheet>
        </div>
      </Tile>

      <Tile title="Notifications" hint="stacking toasts">
        <div className="kit-demo-row">
          <GlassButton size="sm" onClick={() => toaster.success('Changes saved')}>Success</GlassButton>
          <GlassButton size="sm" onClick={() => toaster.info('Update ready', { description: 'Local build ready' })}>Info</GlassButton>
          <GlassButton size="sm" onClick={() => toaster.warning('Cache warm')}>Warning</GlassButton>
          <GlassButton size="sm" onClick={() => toaster.error('Offline mode', { description: 'Network skipped' })}>Error</GlassButton>
          <GlassButton size="sm" material="tinted" className="bg-blue-600 text-white" onClick={sendPromise}>Promise</GlassButton>
          <GlassToaster toaster={toaster} side="bottom" align="end" />
        </div>
      </Tile>

      <Tile title="Accordion" hint="pill morphing" wide>
        <GlassAccordion className="flex flex-wrap items-center justify-center gap-3 py-2">
          <div className="flex gap-2">
            <GlassAccordionPrevious aria-label="Previous item" />
            <GlassAccordionNext aria-label="Next item" />
            <GlassAccordionClose aria-label="Close accordion" />
          </div>
          <GlassAccordionList aria-label="Architecture" className="w-full max-w-md">
            {accordionItems.map((item) => (
              <GlassAccordionItem key={item.value} value={item.value}>
                <GlassAccordionTrigger>{item.title}</GlassAccordionTrigger>
                <GlassAccordionContent>
                  <p style={{ margin: 0, fontSize: 13 }}>{item.text}</p>
                </GlassAccordionContent>
              </GlassAccordionItem>
            ))}
          </GlassAccordionList>
        </GlassAccordion>
      </Tile>
    </div>
  );
}

/* ─── Category 5: Cards & Motion ─────────────────────────────────────────── */
const MARQUEE_COLORS = ['#0a84ff', '#ff6b3d', '#30d158', '#ff375f', '#ffd60a', '#bf5af2'];
const EXIT_MODES: { value: GlassSwipeListExitAnimation; label: string }[] = [
  { value: 'liquid', label: 'Liquid' },
  { value: 'particles', label: 'Particles' },
  { value: 'slide', label: 'Slide' },
  { value: 'scale', label: 'Scale' },
  { value: 'fold', label: 'Fold' },
];
const INITIAL_SWIPE_ITEMS = [
  { id: 1, title: 'Blue Hour', description: 'Mira released a new ambient EP.' },
  { id: 2, title: 'Daily Mix', description: 'Refractive beats tuned for focus.' },
  { id: 3, title: 'Release Notes', description: 'All glass controls ready locally.' },
];
const ORB_STATES: ThinkingOrbState[] = [
  'lens', 'idle', 'listening', 'thinking', 'planning', 'searching', 'connecting', 'working', 'solving', 'writing',
];

function CardsAndMotion() {
  const [exitAnim, setExitAnim] = useState<GlassSwipeListExitAnimation>('liquid');
  const [items, setItems] = useState(INITIAL_SWIPE_ITEMS);
  const [orbState, setOrbState] = useState<ThinkingOrbState>('searching');
  const [marqueePlaying, setMarqueePlaying] = useState(true);

  const remove = (id: GlassSwipeListId) => setItems((prev) => prev.filter((item) => item.id !== id));
  const reset = () => setItems(INITIAL_SWIPE_ITEMS);
  const addStressRows = () =>
    setItems((prev) => [
      ...prev,
      ...Array.from({ length: 5 }, (_, k) => {
        const id = Date.now() + k;
        return {
          id,
          title: `Queue item #${prev.length + k + 1}`,
          description: 'Smooth bounded scrolling and rapid swipe dismissal.',
        };
      }),
    ]);

  return (
    <div className="kit-panel" role="tabpanel" aria-label="Cards & Motion">
      <Tile title="Live Glass Cards" hint={marqueePlaying ? 'moving backdrop' : 'paused'} wide clip>
        <div className="kit-demo-row" style={{ justifyContent: 'flex-end', width: '100%' }}>
          <button
            type="button"
            className="kit-subtle-btn"
            aria-pressed={!marqueePlaying}
            onClick={() => setMarqueePlaying((p) => !p)}
          >
            {marqueePlaying ? 'Pause' : 'Play'}
          </button>
        </div>
        <div className="kit-marquee-stage">
          <div className="kit-marquee-bg" aria-hidden="true">
            <div className="kit-marquee-track" style={{ animationPlayState: marqueePlaying ? 'running' : 'paused' }}>
              {[...MARQUEE_COLORS, ...MARQUEE_COLORS, ...MARQUEE_COLORS].map((c, i) => (
                <span key={i} className="kit-marquee-pill" style={{ background: c }} />
              ))}
            </div>
            <div className="kit-marquee-track kit-marquee-track--rev" style={{ animationPlayState: marqueePlaying ? 'running' : 'paused' }}>
              {[...MARQUEE_COLORS, ...MARQUEE_COLORS, ...MARQUEE_COLORS].map((c, i) => (
                <span key={i} className="kit-marquee-pill" style={{ background: c }} />
              ))}
            </div>
          </div>
          <GlassCard live={marqueePlaying} className="flex size-40 flex-col justify-between p-4" style={{ position: 'relative' }}>
            <div>
              <p style={{ margin: 0, fontSize: 12, fontWeight: 600 }}>Cupertino</p>
              <p style={{ margin: '2px 0 0', fontSize: 38, fontWeight: 300, lineHeight: 1 }}>21°</p>
            </div>
            <div style={{ fontSize: 11, fontWeight: 600 }}>
              <p style={{ margin: 0 }}>Clear sky</p>
              <p style={{ margin: 0, opacity: 0.65 }}>H:24° L:14°</p>
            </div>
          </GlassCard>
          <GlassCard live={marqueePlaying} className="flex h-40 w-56 flex-col justify-between p-4" style={{ position: 'relative' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ fontSize: 13, fontWeight: 650 }}>Focus Queue</span>
              <span style={{ fontSize: 24, fontWeight: 650, fontVariantNumeric: 'tabular-nums' }}>2</span>
            </div>
            <div style={{ display: 'grid', gap: 6, fontSize: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 3, height: 22, borderRadius: 2, background: '#0a84ff' }} />
                <span>Optics benchmark · 10:00</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 3, height: 22, borderRadius: 2, background: '#ff6b3d' }} />
                <span>Safari check · 14:30</span>
              </div>
            </div>
          </GlassCard>
        </div>
      </Tile>

      <Tile title="Swipe List" hint={`exit: ${exitAnim}`}>
        <div className="kit-demo-col" style={{ alignItems: 'stretch' }}>
          <div className="kit-demo-row" style={{ justifyContent: 'space-between', width: '100%' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              {EXIT_MODES.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  className="kit-subtle-btn"
                  aria-pressed={exitAnim === m.value}
                  onClick={() => {
                    setExitAnim(m.value);
                    reset();
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              <button type="button" className="kit-subtle-btn" onClick={addStressRows}>
                +5 Rows
              </button>
              <button type="button" className="kit-subtle-btn" onClick={() => (items.length ? remove(items[0].id) : reset())}>
                {items.length ? 'Play exit' : 'Reset'}
              </button>
            </div>
          </div>
          <GlassSwipeList
            maxHeight={280}
            items={items}
            exitAnimation={exitAnim}
            radius={18}
            actions={[{ id: 'delete', label: 'Delete', color: '#cc3648' }]}
            onAction={(_, item) => remove(item.id)}
            renderLeading={(item) => (
              <span
                className="kit-swipe-art"
                style={{
                  background:
                    item.id === 1
                      ? 'linear-gradient(140deg,#619efa,#333fb1)'
                      : item.id === 2
                        ? 'linear-gradient(140deg,#e78b57,#be3368)'
                        : 'linear-gradient(140deg,#34d399,#0d9488)',
                }}
              >
                <Icon name={item.id === 1 ? 'layers' : item.id === 2 ? 'sun' : 'star'} />
              </span>
            )}
          />
          {!items.length && (
            <div className="kit-demo-col">
              <p className="kit-note">All rows dismissed.</p>
              <GlassButton size="sm" onClick={reset}>Reset list</GlassButton>
            </div>
          )}
        </div>
      </Tile>

      <Tile title="Thinking Orbs" hint={orbState}>
        <div className="kit-demo-col">
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
            <GlassThinkingOrbs state={orbState} size={64} color="#5485fa" />
            <GlassThinkingOrbs state={orbState} size={22} speed={1.2} label={`${orbState}…`} />
          </div>
          <div className="kit-demo-row">
            {ORB_STATES.map((s) => (
              <button key={s} type="button" className="kit-subtle-btn" aria-pressed={orbState === s} onClick={() => setOrbState(s)}>
                {s}
              </button>
            ))}
          </div>
        </div>
      </Tile>

      <Tile title="Progress & Spinner" hint="determinate & busy" wide>
        <div className="kit-glisse-pad kit-demo-row" style={{ gap: 28 }}>
          <div style={{ width: 'min(320px, 100%)', display: 'grid', gap: 10 }}>
            <GlassProgress value={0.68} aria-label="Download progress" />
            <GlassProgress aria-label="Loading" />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <GlassSpinner size="sm" />
            <GlassSpinner size="md" />
            <GlassSpinner size="lg" />
          </div>
        </div>
      </Tile>
    </div>
  );
}

/* ─── Category 6: Media & Pickers ────────────────────────────────────────── */
const SLIDES = [
  { title: 'Aurora', desc: 'Layered cyan optics', bg: 'linear-gradient(145deg,#0891b2,#2563eb,#4f46e5)' },
  { title: 'Ember', desc: 'Warm specular rim', bg: 'linear-gradient(145deg,#f97316,#e11d48,#9333ea)' },
  { title: 'Canopy', desc: 'Deep emerald refraction', bg: 'linear-gradient(145deg,#059669,#0d9488,#0369a1)' },
  { title: 'Dusk', desc: 'Muted indigo glass', bg: 'linear-gradient(145deg,#312e81,#6d28d9,#be185d)' },
  { title: 'Solstice', desc: 'Golden rim dispersion', bg: 'linear-gradient(145deg,#ca8a04,#ea580c,#dc2626)' },
];

function MediaAndPickers() {
  const [reel] = useState(createDateInputController);
  const [pickedDate, setPickedDate] = useState<string | null>(null);

  return (
    <div className="kit-panel" role="tabpanel" aria-label="Media & Pickers">
      <Tile title="Carousel" hint="drag or press play" wide clip>
        <GlassCarousel aria-label="Material scenes" interval={3200} defaultPage={1} slideSize="min(68cqw, 260px)" height="15rem">
          <GlassCarouselSlides bend>
            {SLIDES.map((s) => (
              <GlassCarouselItem key={s.title}>
                <div className="kit-slide-art" style={{ background: s.bg }}>
                  <strong>{s.title}</strong>
                  <span>{s.desc}</span>
                </div>
              </GlassCarouselItem>
            ))}
          </GlassCarouselSlides>
          <GlassCarouselControls className="justify-center">
            <GlassCarouselPlay />
            <GlassCarouselIndicators />
          </GlassCarouselControls>
        </GlassCarousel>
      </Tile>

      <Tile title="Date Reel" hint={pickedDate ? pickedDate.slice(0, 16).replace('T', ' ') : 'flick a column'} wide>
        <div className="kit-demo-col">
          <GlassDateReel
            aria-label="Schedule time"
            controller={reel}
            defaultValue={isoAt(1, 9)}
            minuteStep={5}
            onValueChange={setPickedDate}
          />
          <div className="kit-demo-row">
            <GlassButton size="sm" onClick={() => reel.setValue(isoAt(0, Math.min(23, new Date().getHours() + 1)))}>
              +1 hour
            </GlassButton>
            <GlassButton size="sm" onClick={() => reel.setValue(isoAt(1, 9))}>
              Tomorrow 9:00
            </GlassButton>
            <GlassButton size="sm" material="tinted" className="bg-violet-600 text-white" onClick={() => reel.setValue(isoAt(7, 9))}>
              Next week
            </GlassButton>
          </div>
        </div>
      </Tile>
    </div>
  );
}

/* ─── Root Lab Component ─────────────────────────────────────────────────── */
export function Kit({
  theme = 'dark',
  scene = 0,
  onThemeChange,
}: {
  theme?: 'dark' | 'light';
  scene?: number;
  onThemeChange?: (next: 'dark' | 'light') => void;
} = {}) {
  const [cat, setCat] = useState(0);
  const [tempo, setTempo] = useState<'default' | 'quick'>('default');
  const [localTheme, setLocalTheme] = useState<'dark' | 'light'>(theme);
  const activeTheme = onThemeChange ? theme : localTheme;
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setGlassTempo(tempo);
  }, [tempo]);

  useEffect(() => {
    const html = document.documentElement;
    const prev = html.dataset.theme;
    const prevScheme = html.style.colorScheme;
    html.dataset.theme = activeTheme;
    html.style.colorScheme = activeTheme;
    const raf = requestAnimationFrame(() => {
      if (rootRef.current) followGlass(rootRef.current);
      window.dispatchEvent(new Event('glass-refresh'));
    });
    return () => {
      cancelAnimationFrame(raf);
      if (prev === undefined) delete html.dataset.theme;
      else html.dataset.theme = prev;
      html.style.colorScheme = prevScheme;
    };
  }, [activeTheme]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      if (rootRef.current) followGlass(rootRef.current);
      window.dispatchEvent(new Event('glass-refresh'));
    });
    return () => cancelAnimationFrame(raf);
  }, [scene]);

  const toggleTheme = () => {
    const next = activeTheme === 'dark' ? 'light' : 'dark';
    if (onThemeChange) onThemeChange(next);
    else setLocalTheme(next);
  };

  return (
    <div ref={rootRef} className={`kit-root ${activeTheme}`} data-theme={activeTheme}>
      <div className="kit-topbar">
        <div className="kit-catbar" role="tablist" aria-label="Lab categories">
          {CATEGORIES.map((name, i) => (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={cat === i}
              className="kit-cat"
              onClick={() => setCat(i)}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="kit-top-actions">
          <div className="kit-tempo-group" role="group" aria-label="Motion tempo">
            <button
              type="button"
              className="kit-subtle-btn"
              aria-pressed={tempo === 'default'}
              onClick={() => setTempo('default')}
            >
              Default
            </button>
            <button
              type="button"
              className="kit-subtle-btn"
              aria-pressed={tempo === 'quick'}
              onClick={() => setTempo('quick')}
            >
              Quick
            </button>
          </div>
          <button type="button" className="kit-theme-btn" aria-label="Toggle theme" onClick={toggleTheme}>
            <Icon name={activeTheme === 'dark' ? 'sun' : 'circle'} />
            {activeTheme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>
      </div>

      <div key={cat} className="kit-panel-enter">
        {cat === 0 && <ButtonsAndTabs />}
        {cat === 1 && <NavigationCategory />}
        {cat === 2 && <ControlsCategory />}
        {cat === 3 && <OverlaysAndMenus />}
        {cat === 4 && <CardsAndMotion />}
        {cat === 5 && <MediaAndPickers />}
      </div>
    </div>
  );
}
