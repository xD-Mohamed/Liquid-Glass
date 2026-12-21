// @xd-mohamed/liquid-glass — Universal Liquid Glass UI library for React & Next.js
// v5.0.0 — One canonical Glass* component per UI type. See llms.txt & docs/AI-GUIDE.md.

import './styles/base.css';
import './kit/kit-base.css';
import './kit/kit-utilities.css';
import './kit/glass-tab-bar.css';
import './kit/glass-swipe-list.css';
import './kit/glass-thinking-orbs.css';
import './glisse/styles.css';

// ── Buttons & Actions ────────────────────────────────────────────────────────
/**
 * Clear or tinted WebGL2 glass buttons, async morphing action buttons, nested
 * button groups with reveal-on-hover labels, and slide-to-confirm tracks.
 */
export {
  GlassButton,
  type GlassButtonProps,
  type GlassButtonSize,
  GlassActionButton,
  type GlassActionButtonProps,
  type GlassActionState,
  type GlassActionSweep,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
  GlassButtonGroupText,
  type GlassButtonGroupProps,
  type GlassButtonGroupItemProps,
  type GlassButtonGroupSize,
  type GlassButtonGroupOrientation,
  GlassSlideToConfirm,
  type GlassSlideToConfirmProps,
  type GlassSlideState,
  type GlassSlideSize,
} from './kit';

// ── Navigation & Bars ────────────────────────────────────────────────────────
/**
 * Floating navigation components: heavy liquid `GlassTabBar` (`size`,
 * `activeColor`, `highlightColor`, `searchOrbColor`, `searchOrbState`,
 * multi-item scaling, optional detached Search orb droplet, scroll collapse),
 * `GlassToolbar`, and responsive collapsible `GlassSidebar` (`Cmd/Ctrl+B`).
 */
export {
  GlassTabBar,
  type GlassTabBarProps,
  type GlassTabBarItem,
  type GlassTabBarMode,
  type GlassTabBarSize,
} from './kit';

export {
  Toolbar as GlassToolbar,
  ToolbarTitle as GlassToolbarTitle,
  type ToolbarEntry as GlassToolbarEntry,
  type ToolbarItem as GlassToolbarItem,
  type ToolbarProps as GlassToolbarProps,
  type ToolbarTitleProps as GlassToolbarTitleProps,
  Sidebar as GlassSidebar,
  SidebarContent as GlassSidebarContent,
  SidebarFooter as GlassSidebarFooter,
  SidebarGroup as GlassSidebarGroup,
  SidebarGroupAction as GlassSidebarGroupAction,
  SidebarGroupContent as GlassSidebarGroupContent,
  SidebarGroupLabel as GlassSidebarGroupLabel,
  SidebarHeader as GlassSidebarHeader,
  SidebarInset as GlassSidebarInset,
  SidebarMenu as GlassSidebarMenu,
  SidebarMenuAction as GlassSidebarMenuAction,
  SidebarMenuBadge as GlassSidebarMenuBadge,
  SidebarMenuButton as GlassSidebarMenuButton,
  SidebarMenuItem as GlassSidebarMenuItem,
  SidebarMenuSub as GlassSidebarMenuSub,
  SidebarMenuSubButton as GlassSidebarMenuSubButton,
  SidebarMenuSubItem as GlassSidebarMenuSubItem,
  SidebarProvider as GlassSidebarProvider,
  SidebarSeparator as GlassSidebarSeparator,
  SidebarTrigger as GlassSidebarTrigger,
  useSidebar as useGlassSidebar,
  type SidebarCollapsible as GlassSidebarCollapsible,
  type SidebarContextValue as GlassSidebarContextValue,
  type SidebarGroupProps as GlassSidebarGroupProps,
  type SidebarMenuActionProps as GlassSidebarMenuActionProps,
  type SidebarMenuButtonProps as GlassSidebarMenuButtonProps,
  type SidebarMenuItemProps as GlassSidebarMenuItemProps,
  type SidebarMenuSubButtonProps as GlassSidebarMenuSubButtonProps,
  type SidebarProps as GlassSidebarProps,
  type SidebarProviderProps as GlassSidebarProviderProps,
} from './glisse';

// ── Tabs & Counters ──────────────────────────────────────────────────────────
/**
 * Sliding WebGL2 lens segmented tabs (`GlassTabs` — pure neutral glass lens;
 * `accentColor` colours the active label/icon, `highlightClassName` overrides
 * the pill if desired, `GlassTabOption.disabled` disables individual items),
 * rolling digit drum counters (`GlassCounter`), and low-level neutral crystal
 * `GlassLens` host primitive (`dispersion: 0`, `mirror: 0`, `caustic: 0`, zero
 * surrounding-colour bleed).
 */
export {
  GlassTabs,
  type GlassTabsProps,
  type GlassTabOption,
  GlassCounter,
  REEL,
  type GlassCounterProps,
  GlassLens,
  type GlassLensProps,
} from './kit';

// ── Form Controls ────────────────────────────────────────────────────────────
/**
 * Optical canvas form controls (`GlassCheckbox`, `GlassSwitch` with `className`
 * & `fullWidth`, `GlassSlider`), morphing `GlassSelect`, validated `GlassInput`
 * (keyboard-only rounded host focus ring), multi-layer `GlassSearch`
 * (`value`/`onValueChange`, controlled `layer`/`onLayerChange`, `renderItem`,
 * `onSubmit`, `hideResults`/`showResults`, `suggestions`, `debounceMs`,
 * `layersAfter={0}`, `dir="auto"`), multiline `GlassComposer`, and built-in
 * `GlassIcon` stroke set.
 */
export {
  GlassCheckbox,
  useGlassCap,
  type CheckboxProps as GlassCheckboxProps,
  GlassSwitch,
  type SwitchProps as GlassSwitchProps,
  GlassSlider,
  type RangeSliderProps as GlassSliderProps,
  GlassSelect,
  type GlassSelectOption,
  type GlassSelectProps,
  GlassInput,
  GlassInputError,
  INPUT_SHAKE,
  INPUT_ERROR,
  type GlassInputSize,
  type GlassInputProps,
  type GlassInputErrorProps,
  GlassSearch,
  SEARCH,
  SEARCH_QUICK,
  type GlassSearchItem,
  type GlassSearchLayer,
  type GlassSearchProps,
  GlassIcon,
  iconNames,
  iconShapes,
  type IconName as GlassIconName,
  type IconProps as GlassIconProps,
} from './kit';

export { GlassComposer, type GlassComposerProps, type GlassComposerSize } from './components/GlassComposer';

// ── Overlays & Menus ─────────────────────────────────────────────────────────
/**
 * Dialogs, anchored popovers (`asChild`, `size`, `iconOnly` on
 * `GlassPopoverTrigger`), morphing pull-down & dropdown menus (`asChild`,
 * `size`, `iconOnly` on `GlassMenuTrigger` and `GlassDropdownMenuTrigger`),
 * right-click context menus, draggable bottom sheets, stacking toasts, and pill
 * accordions. All kit styles ship in CSS
 * (`@layer ui-sdk, properties, theme, base, components, utilities;`) with zero
 * inline style elements for strict CSP `style-src 'self'`.
 */
export {
  GlassDialog,
  GlassDialogTrigger,
  GlassDialogContent,
  GlassDialogIcon,
  GlassDialogTitle,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogClose,
  createAlertDialogController,
  createConfirm,
  createDialogController,
  type GlassDialogProps,
  type GlassDialogTriggerProps,
  type GlassDialogContentProps,
  type GlassDialogCloseProps,
  GlassPopover,
  GlassPopoverTrigger,
  GlassPopoverContent,
  GlassPopoverTitle,
  GlassPopoverDescription,
  GlassPopoverClose,
  type GlassPopoverProps,
  type GlassPopoverTriggerProps,
  type GlassPopoverContentProps,
  type GlassPopoverCloseProps,
  GlassMenu,
  GlassMenuTrigger,
  type GlassMenuTriggerSize,
  GlassMenuContent,
  GlassMenuItem,
  GlassMenuCheckboxItem,
  GlassMenuRadioGroup,
  GlassMenuRadioItem,
  GlassMenuGroup,
  GlassMenuLabel,
  GlassMenuShortcut,
  GlassMenuSeparator,
  GlassMenuSub,
  GlassMenuSubTrigger,
  GlassMenuSubContent,
  type GlassMenuProps,
  type GlassMenuTriggerProps,
  type GlassMenuContentProps,
  type GlassMenuItemProps,
  type GlassMenuCheckboxItemProps,
  type GlassMenuRadioItemProps,
  type GlassMenuSubTriggerProps,
  GlassDropdownMenu,
  GlassDropdownMenuTrigger,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuSeparator,
  type GlassDropdownMenuProps,
  type GlassDropdownMenuTriggerProps,
  type GlassDropdownMenuContentProps,
  type GlassDropdownMenuItemProps,
  GlassToaster,
  GlassToast,
  GlassToastTitle,
  GlassToastDescription,
  GlassToastAction,
  GlassToastClose,
  createToaster,
  toast,
  HAZE,
  ARRIVE,
  LEAVE,
  type GlassToastData,
  type GlassToasterProps,
  type GlassToastProps,
  GlassAccordion,
  GlassAccordionList,
  GlassAccordionItem,
  GlassAccordionTrigger,
  GlassAccordionContent,
  GlassAccordionPrevious,
  GlassAccordionNext,
  GlassAccordionClose,
  createAccordionController,
  type GlassAccordionVariant,
  type GlassAccordionProps,
  type GlassAccordionListProps,
  type GlassAccordionItemProps,
  type GlassAccordionTriggerProps,
  type GlassAccordionContentProps,
  type GlassAccordionControlProps,
} from './kit';

export { ContextMenu as GlassContextMenu, type ContextMenuProps as GlassContextMenuProps } from './glisse';
export { GlassSheet, type GlassSheetProps, type GlassSheetDetent } from './components/GlassSheet';

// ── Cards, Lists & Status ────────────────────────────────────────────────────
/**
 * Live WebGL2 refracting cards, animated corner badges, swipe-to-dismiss lists
 * (5 exit animations: liquid, particles, slide, scale, fold), animated thinking
 * orbs (9 states), progress bars, and activity spinners.
 */
export {
  GlassCard,
  type GlassCardProps,
  GlassBadge,
  type GlassBadgeProps,
  GlassSwipeList,
  type GlassSwipeListProps,
  type GlassSwipeListId,
  type GlassSwipeListExitAnimation,
  type GlassSwipeListAction,
  type GlassSwipeListItem,
  GlassThinkingOrbs,
  type GlassThinkingOrbsProps,
  type ThinkingOrbState,
} from './kit';

export {
  Progress as GlassProgress,
  type ProgressProps as GlassProgressProps,
  Spinner as GlassSpinner,
  type SpinnerProps as GlassSpinnerProps,
} from './glisse';

// ── Media & Pickers ──────────────────────────────────────────────────────────
/**
 * Draggable bent-optics carousels and flickable multi-column date/time reels.
 */
export {
  GlassCarousel,
  GlassCarouselSlides,
  GlassCarouselItem,
  GlassCarouselControls,
  GlassCarouselIndicators,
  GlassCarouselPlay,
  GlassCarouselPrevious,
  GlassCarouselNext,
  createCarouselController,
  CAROUSEL,
  type GlassCarouselProps,
  type GlassCarouselSlidesProps,
  type GlassCarouselItemProps,
  type GlassCarouselControlsProps,
  type GlassCarouselIndicatorsProps,
  type GlassCarouselStepProps,
  type GlassCarouselPlayProps,
  GlassDateReel,
  DATE_REEL,
  type GlassDateReelMode,
  type GlassDateReelProps,
} from './kit';

// ── Primitives & Engine ──────────────────────────────────────────────────────
/**
 * Composable optical primitives, shared WebGL2 engine access, page transitions,
 * quality/tempo controls, spring helpers, and haptics.
 */
export {
  GlassLayer,
  GlassStyles,
  GlassSwap,
  GlassReveal,
  GLASS_REVEAL,
  GLASS_CSS,
  followGlass,
  lightGlass,
  whenSettled,
  useGlassTempo,
  getGlassEngine,
  setGlassTempo,
  glassTempo,
  onGlassTempo,
  tempoOf,
  TEMPO_CSS,
  QUICK,
  stepSpring,
  cohesionSoftness,
  rubberBand,
  surfaceColorOf,
  lerp,
  clamp,
  smooth,
  mixRgb,
  rgbCss,
  GLOW,
  GLOW_SMALL,
  GLOW_BRIEF,
  MORPH_GLOW,
  MORPH_GLOW_SMALL,
  MIRROR,
  LIGHT,
  PULL,
  COHESION,
  BUD,
  HANDED_ON,
  GOOEY,
  MORPH,
  MENU,
  DESIGN_HEIGHT,
  drawDom,
  drawAround,
  SWEEP,
  SWEEP_CSS,
  sweepPage,
  sweepFrom,
  warmSweep,
  pullPage,
  GATHER,
  canGather,
  gatherPage,
  warmLean,
  leanPage,
  GlassPopupAnchor,
  GlassPopupSurface,
  GlassPopupText,
  GlassPopupContext,
  SURFACE_CARD,
  OVER_CENTER,
  OVER_EDGE,
  spellLabel,
  useGlassPopup,
  type GlassLayerProps,
  type GlassMaterial,
  type GlassDroplet,
  type GlassOptics,
  type GlassTempo,
  type GlassEngine,
  type GlassView,
  type GlassLensSpec,
  type Rgb,
  type Rgba,
  type DomSnapshotOptions,
  type SweepFrom,
  type SweepLook,
  type SweepWave,
  type SweepOptions,
  type GatherOptions,
  type PageLean,
  type GlassPopup,
  type GlassPopupFrom,
  type GlassPopupOpening,
} from './kit';

export * from './components/GlassEffect';
export { GlassBackgroundExtension, type GlassBackgroundExtensionProps } from './components/GlassEffect/GlassBackgroundExtension';
export * from './components/GlassEffectContainer';

export { useRefraction, canRefractBackdrop, type GlassShape, type GlassKind } from './engine/refraction';
export { setGlassQuality, type GlassQuality } from './engine/quality';
export { usePress, type PressOptions, type GlassHoverEffect } from './engine/press';
export { createSpring, springFrom, SPRINGS, type Spring, type SpringConfig } from './engine/spring';
export { haptic } from './engine/haptics';
