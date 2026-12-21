import './kit-base.css'
import './kit-utilities.css'
import './glass-swipe-list.css'
import './glass-thinking-orbs.css'
import './glass-tab-bar.css'

// Liquid Glass — complete React kit built on one shared WebGL2 engine.

// Core layer, styles & engine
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
  type GlassLayerProps,
  type GlassMaterial,
  type GlassDroplet,
  type GlassOptics,
} from './glass-layer'

export {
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
  SPRINGS,
  PULL,
  COHESION,
  BUD,
  HANDED_ON,
  GOOEY,
  MORPH,
  MENU,
  DESIGN_HEIGHT,
  type GlassTempo,
  type GlassEngine,
  type GlassView,
  type GlassLens as GlassLensSpec,
  type Spring,
  type Rgb,
  type Rgba,
} from './engine'

export { drawDom, drawAround, type DomSnapshotOptions } from './dom-snapshot'

// Page motion helpers
export {
  SWEEP,
  SWEEP_CSS,
  sweepPage,
  sweepFrom,
  warmSweep,
  pullPage,
  type SweepFrom,
  type SweepLook,
  type SweepWave,
  type SweepOptions,
} from './glass-sweep'

export {
  GATHER,
  canGather,
  gatherPage,
  warmLean,
  leanPage,
  type GatherOptions,
  type PageLean,
} from './glass-gather'

// Primary glass components
export { GlassButton, type GlassButtonProps, type GlassButtonSize } from './glass-button'
export {
  GlassActionButton,
  type GlassActionButtonProps,
  type GlassActionState,
  type GlassActionSweep,
} from './glass-action-button'
export {
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
  GlassButtonGroupText,
  type GlassButtonGroupProps,
  type GlassButtonGroupItemProps,
  type GlassButtonGroupSize,
  type GlassButtonGroupOrientation,
} from './glass-button-group'
export { GlassTabs, type GlassTabsProps, type GlassTabOption } from './glass-tabs'
export { GlassBadge, type GlassBadgeProps } from './glass-badge'
export {
  GlassSlideToConfirm,
  type GlassSlideToConfirmProps,
  type GlassSlideState,
  type GlassSlideSize,
} from './glass-slide-to-confirm'
export { GlassCard, type GlassCardProps } from './glass-card'
export { GlassLens, type GlassLensProps } from './glass-lens'
export {
  GlassPopupAnchor,
  GlassPopupSurface,
  GlassPopupText,
  GlassPopupContext,
  SURFACE_CARD,
  OVER_CENTER,
  OVER_EDGE,
  spellLabel,
  useGlassPopup,
  type GlassPopup,
  type GlassPopupFrom,
  type GlassPopupOpening,
} from './glass-popup'
export { GlassCounter, REEL, type GlassCounterProps } from './glass-counter'

// Full glass component suite
export {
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
} from './glass-accordion'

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
} from './glass-carousel'

export {
  GlassDateReel,
  DATE_REEL,
  type GlassDateReelMode,
  type GlassDateReelProps,
} from './glass-date-reel'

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
} from './glass-dialog'

export {
  GlassDropdownMenu,
  GlassDropdownMenuTrigger,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuSeparator,
  type GlassDropdownMenuProps,
  type GlassDropdownMenuTriggerProps,
  type GlassDropdownMenuContentProps,
  type GlassDropdownMenuItemProps,
} from './glass-dropdown-menu'

export {
  GlassInput,
  GlassInputError,
  INPUT_SHAKE,
  INPUT_ERROR,
  type GlassInputSize,
  type GlassInputProps,
  type GlassInputErrorProps,
} from './glass-input'

export {
  GlassMenu,
  GlassMenuTrigger,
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
  type GlassMenuTriggerSize,
  type GlassMenuTriggerProps,
  type GlassMenuContentProps,
  type GlassMenuItemProps,
  type GlassMenuCheckboxItemProps,
  type GlassMenuRadioItemProps,
  type GlassMenuSubTriggerProps,
} from './glass-menu'

export {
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
} from './glass-popover'

export {
  GlassSearch,
  SEARCH,
  SEARCH_QUICK,
  type GlassSearchItem,
  type GlassSearchLayer,
  type GlassSearchProps,
} from './glass-search'

export {
  GlassSelect,
  type GlassSelectOption,
  type GlassSelectProps,
} from './glass-select'

export {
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
} from './glass-toast'

// Ported TuDouPn components
export {
  GlassSwipeList,
  type GlassSwipeListProps,
  type GlassSwipeListId,
  type GlassSwipeListExitAnimation,
  type GlassSwipeListAction,
  type GlassSwipeListItem,
} from './glass-swipe-list'

export {
  GlassThinkingOrbs,
  type GlassThinkingOrbsProps,
  type ThinkingOrbState,
} from './glass-thinking-orbs'

export {
  GlassTabBar,
  type GlassTabBarProps,
  type GlassTabBarItem,
  type GlassTabBarMode,
  type GlassTabBarSize,
} from './glass-tab-bar'

// Controls (plus canonical Glass* aliases)
export { Checkbox, Checkbox as GlassCheckbox, useGlassCap, type CheckboxProps } from './controls/Checkbox'
export { RangeSlider, RangeSlider as GlassSlider, type RangeSliderProps } from './controls/RangeSlider'
export { Switch, Switch as GlassSwitch, type SwitchProps } from './controls/Switch'
export {
  Icon,
  Icon as GlassIcon,
  iconNames,
  iconShapes,
  type IconName,
  type IconProps,
} from './controls/Icon'
