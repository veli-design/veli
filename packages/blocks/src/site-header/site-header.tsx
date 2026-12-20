'use client';

import {
  useCallback,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type Ref,
  type RefObject,
  type TransitionEvent,
} from 'react';
import { Button as AriaButton, ModalContext } from 'react-aria-components';
import { CaretDownIcon, ListIcon, MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react';
import { Button, type ButtonProps } from '@veli-design/react/button';
import { motion, useReducedMotion } from 'motion/react';

import { AppSwitcher, type SiteHeaderAppSwitcherLabels } from './app-switcher';
import type {
  SiteHeaderSwitcherInfoParagraph,
  SiteHeaderSwitcherItem,
  SiteHeaderSwitcherSection,
} from './app-switcher-tiles';
import {
  HeaderLanguageMenu,
  schemeFromThemeOption,
  themeOptionFromScheme,
  type SiteHeaderColorScheme,
  type SiteHeaderControlsLabels,
  type SiteHeaderLanguageOption,
  type SiteHeaderThemeOption,
} from './header-controls';
import {
  caretTransition,
  chromeFadeOutTransition,
  COLLAPSE_MS,
  DURATION,
  EASE_DRAWER_CSS,
  EASE_OUT,
  EXPAND_MS,
  fadeTransition,
  HEADER_DOCK_MS,
  mobileMenuCloseTransition,
  mobileMenuOpenTransition,
  OFFICIAL_BANNER_MS,
  SHEET_MENU_YIELD_MS,
  surfaceChromeTransitionFor,
  surfaceGeometryTransitionFor,
} from './motion';
import {
  ActionsInBarContext,
  ActionsInBarProvider,
  ClosingMenuActions,
  MobileNavPanel,
  ShellNavLink,
  type SiteHeaderMobileActions,
  type SiteHeaderNavItem,
} from './mobile-nav';
import { OfficialWebsiteBanner, type OfficialBannerLabels } from './official-banner';
import {
  HeaderSearchControl,
  type SiteHeaderSearchConfig,
  type SiteHeaderSearchRenderProps,
  type SiteHeaderSearchSuggestion,
} from './search-dialog';
import {
  HEADER_HEIGHT,
  OFFICIAL_BANNER_COLLAPSED_HEIGHT,
  useHeaderScrollMode,
} from './use-header-scroll';
import { ACTIONS_IN_BAR_QUERY, DESKTOP_NAV_QUERY, useMinWidthMatch } from './use-min-width-match';

export type {
  SiteHeaderMobileActions,
  SiteHeaderNavItem,
  SiteHeaderSwitcherItem,
  SiteHeaderSwitcherSection,
  SiteHeaderSwitcherInfoParagraph,
  SiteHeaderColorScheme,
  SiteHeaderLanguageOption,
  SiteHeaderThemeOption,
  SiteHeaderSearchConfig,
  SiteHeaderSearchRenderProps,
  SiteHeaderSearchSuggestion,
};

export type SiteHeaderLabels = SiteHeaderAppSwitcherLabels &
  SiteHeaderControlsLabels &
  OfficialBannerLabels & {
    openAppSwitcher: string;
    closeAppSwitcher: string;
    menuOpen: string;
    menuClose: string;
    siteMenu: string;
    primaryNav: string;
    skipToMain: string;
  };

const DEFAULT_SKIP_TO_MAIN_HREF = '#main-content';

function SkipToMainLink({ href, label, hidden }: { href: string; label: string; hidden: boolean }) {
  return (
    <a
      href={href}
      onClick={() => {
        // Re-activating the same hash does not move focus on its own.
        if (!href.startsWith('#')) return;
        let id = href.slice(1);
        try {
          id = decodeURIComponent(id);
        } catch {
          // Malformed percent-encoding: use the raw fragment as the id.
        }
        document.getElementById(id)?.focus();
      }}
      className="bg-button-secondary text-base-inverted hover:bg-button-secondary-hover active:bg-button-secondary-pressed focus-visible:ring-border-focus focus-visible:ring-offset-bg-surface-base type-body-sm-medium absolute start-0 top-0 h-px w-px overflow-hidden whitespace-nowrap no-underline [clip-path:inset(50%)] focus:fixed focus:start-3 focus:top-3 focus:z-70 focus:inline-flex focus:h-auto focus:w-auto focus:items-center focus:overflow-visible focus:rounded-full focus:px-4 focus:py-2.5 focus:shadow-lg focus:[clip-path:none] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-offset-2 forced-colors:focus-visible:outline-solid [&:lang(dv)]:focus:py-1.5"
      aria-hidden={hidden || undefined}
      inert={hidden || undefined}
      tabIndex={hidden ? -1 : undefined}
    >
      {label}
    </a>
  );
}

/** Figma open panel: 24px top pad above the nav row */
const OPEN_PAD_TOP = 24;
/** Lead-in so expanded banner details dissolve in place before the header rises across them. */
const BANNER_EXPANDED_EXIT_LEAD_MS = 90;
/** Delay before silently resetting expanded banner state while the switcher covers the page. */
const BANNER_EXPANDED_RESET_MS = 260;

function subscribeCanHover(onChange: () => void) {
  const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}

function useCanHover() {
  return useSyncExternalStore(
    subscribeCanHover,
    () => window.matchMedia('(hover: hover) and (pointer: fine)').matches,
    () => false,
  );
}

function DesktopNav({
  navItems,
  hidden,
  prefersReducedMotion,
  primaryNavLabel,
  renderLink,
}: {
  navItems: SiteHeaderNavItem[];
  hidden: boolean;
  prefersReducedMotion: boolean | null;
  primaryNavLabel: string;
  renderLink?: (
    item: SiteHeaderNavItem,
    className: string,
    children: ReactNode,
    options?: { onClick?: () => void },
  ) => ReactNode;
}) {
  return (
    <motion.nav
      className="hidden min-w-0 flex-1 items-center min-[1121px]:flex"
      animate={{ opacity: hidden ? 0 : 1 }}
      transition={
        prefersReducedMotion ? { duration: 0 } : hidden ? chromeFadeOutTransition : fadeTransition
      }
      style={{ pointerEvents: hidden ? 'none' : 'auto' }}
      aria-label={primaryNavLabel}
      aria-hidden={hidden || undefined}
      inert={hidden || undefined}
    >
      {navItems.map((item) => {
        const { href, label, external, current } = item;
        const className = current
          ? 'type-body-md-medium text-text-base-emphasis bg-primary-alpha-200 duration-fast ease-out-quad inline-flex h-9 items-center justify-center rounded-4xl px-5 transition-[transform,background-color] active:scale-[1.02]'
          : 'type-body-md-medium text-text-base hover:bg-neutral-alpha-200 active:bg-neutral-alpha-300 duration-fast ease-out-quad inline-flex h-9 items-center justify-center rounded-2xl px-5 transition-[transform,background-color] active:scale-[1.02]';
        return renderLink ? (
          <span key={href} className={hidden ? 'pointer-events-none' : undefined}>
            {renderLink(item, className, label)}
          </span>
        ) : (
          <ShellNavLink
            key={href}
            href={href}
            external={external}
            tabIndex={hidden ? -1 : undefined}
            className={className}
            aria-current={current ? 'page' : undefined}
          >
            {label}
          </ShellNavLink>
        );
      })}
    </motion.nav>
  );
}

/**
 * Positions a bottom sheet at the viewport's bottom edge before React Aria's
 * enter scroll begins so it rises immediately alongside the closing menu
 * instead of crossing offscreen space first.
 */
function startBottomSheetAtEdge(overlay: Element) {
  if (overlay.getAttribute('data-position') !== 'bottom') return false;
  const scroller = overlay.querySelector<HTMLElement>('[data-sheet-scroll]');
  const sheet = overlay.querySelector<HTMLElement>('[data-sheet-content], .veli-sheet');
  if (!scroller || !sheet || scroller.scrollTop > 0) return false;
  const target = scroller.scrollHeight - scroller.clientHeight;
  const deadZone = Math.floor(target - sheet.getBoundingClientRect().height - 2);
  if (deadZone <= 0) return false;

  const previousSnap = scroller.style.scrollSnapType;
  let restored = false;
  const restoreSnap = () => {
    if (restored) return;
    restored = true;
    scroller.style.scrollSnapType = previousSnap;
    scroller.removeEventListener('scrollend', onScrollEnd, true);
    window.clearTimeout(fallback);
  };
  const onScrollEnd = (event: Event) => {
    // Jumping to `deadZone` queues a scrollend before React Aria's smooth enter finishes.
    // Swallow that stale event so `onEnter` and `data-entering` wait for the resting detent.
    if (Math.abs(scroller.scrollTop - target) > 2) {
      event.stopImmediatePropagation();
      return;
    }
    restoreSnap();
  };
  const fallback = window.setTimeout(restoreSnap, 700);
  scroller.addEventListener('scrollend', onScrollEnd, true);
  scroller.style.scrollSnapType = 'none';
  scroller.scrollTop = deadZone;
  return true;
}

function PersistentActionAnchor({
  slot,
  parked,
  rescueRef,
  showInBar = false,
  children,
}: {
  slot: HTMLElement | null;
  parked: boolean;
  rescueRef?: RefObject<(() => void) | null>;
  showInBar?: boolean;
  children: ReactNode;
}) {
  const homeRef = useRef<HTMLDivElement>(null);
  const [anchor, setAnchor] = useState<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const home = homeRef.current;
    if (!rescueRef) return;
    rescueRef.current = () => {
      if (anchor && home && anchor.parentElement !== home) {
        home.appendChild(anchor);
      }
    };
    return () => {
      rescueRef.current = null;
    };
  }, [anchor, rescueRef]);

  useLayoutEffect(() => {
    const home = homeRef.current;
    if (!anchor || !home) return;
    const parent = !parked && slot ? slot : home;
    if (anchor.parentElement !== parent) parent.appendChild(anchor);
    return () => {
      if (anchor.parentElement === parent && parent !== home) {
        home.appendChild(anchor);
      }
    };
  }, [anchor, parked, slot]);

  return (
    <div
      ref={homeRef}
      data-sheet-action-park={showInBar ? undefined : ''}
      className={showInBar ? 'hidden items-center gap-2 sm:flex' : 'hidden'}
    >
      {/* Render the controls on the server and move the same mounted instance into the menu. */}
      <div ref={setAnchor} className="contents">
        {children}
      </div>
    </div>
  );
}

function HeaderLogoButton({
  logo,
  title,
  isOpen,
  isExpanded,
  isFloating,
  titleId,
  prefersReducedMotion,
  openLabel,
  closeLabel,
  onOpen,
  onClose,
  onHoverStart,
  onHoverEnd,
}: {
  logo: ReactNode;
  title?: string;
  isOpen: boolean;
  isExpanded: boolean;
  isFloating: boolean;
  titleId: string;
  prefersReducedMotion: boolean | null;
  openLabel: string;
  closeLabel: string;
  onOpen: () => void;
  onClose: () => void;
  onHoverStart: () => void;
  onHoverEnd: () => void;
}) {
  const canHover = useCanHover();
  const iconTransition = prefersReducedMotion ? { duration: 0 } : caretTransition;
  // Closed and open share the hover-pill pad. The open row already matches the
  // panel inset (px-6 / xl:px-12), so a matching negative start margin keeps
  // the mark on that inset while the fill keeps the pad.
  const logoShiftMs = isExpanded ? EXPAND_MS : COLLAPSE_MS;
  const logoTransition = prefersReducedMotion
    ? undefined
    : `color 150ms, background-color 150ms, border-color 150ms, text-decoration-color 150ms, fill 150ms, stroke 150ms, margin-inline-start ${logoShiftMs}ms ${EASE_DRAWER_CSS}, padding-inline-start ${logoShiftMs}ms ${EASE_DRAWER_CSS}`;
  // Dhivehi body line boxes are taller than English. Two lines plus py-2
  // make this button as tall as the header. RTL uses 2px of vertical
  // padding so the button sits inside the 72px bar. The 56px minimum
  // matches the one-line height py-2 already produces.
  const logoShape = `rounded-xl py-2 ps-2 pe-1 lg:ps-3 lg:pe-2 ${
    title ? 'gap-3 lg:gap-4 rtl:min-h-14 rtl:py-0.5' : 'shrink-0 gap-2'
  }`;

  return (
    <AriaButton
      data-header-logo=""
      className={`hover:bg-button-secondary-subtle focus-visible:ring-border-focus pointer-events-auto flex min-w-0 cursor-pointer bg-transparent focus-visible:ring-2 focus-visible:outline-none motion-reduce:transition-none ${
        title ? 'items-center' : 'items-start'
      } ${isExpanded ? '-ms-2 lg:-ms-3 ' : ''}${logoShape}`}
      style={logoTransition ? { transition: logoTransition } : undefined}
      aria-label={isOpen ? closeLabel : openLabel}
      aria-expanded={isOpen}
      aria-haspopup="dialog"
      aria-controls={titleId}
      onPress={isOpen ? onClose : onOpen}
      onHoverStart={() => {
        if (canHover) onHoverStart();
      }}
      onHoverEnd={() => {
        if (canHover) onHoverEnd();
      }}
      onFocusChange={(focused) => {
        if (focused) onHoverStart();
        else onHoverEnd();
      }}
    >
      {title ? (
        <>
          <span className="relative block size-10 shrink-0" aria-hidden>
            {logo}
          </span>
          <span
            className={`text-text-base-emphasis min-w-0 max-w-[320px] text-start transition-[font-size] duration-300 ease-[var(--veli-header-ease-drawer,cubic-bezier(0.32,0.72,0,1))] motion-reduce:transition-none ${
              isFloating
                ? 'type-body-md-medium leading-6'
                : 'type-body-sm-medium min-[1121px]:type-body-md-medium leading-5 min-[1121px]:leading-6'
            }`}
            aria-hidden
          >
            {title}
          </span>
        </>
      ) : (
        <span className="relative block shrink-0" aria-hidden>
          {logo}
        </span>
      )}
      <motion.span
        // Wordmark-only: lift onto the x-height (descenders pull the glyph-box center down).
        // Use margin so this does not fight the rotate transform.
        className={`text-text-base-strong inline-flex size-8 shrink-0 items-center justify-center ${
          title ? '' : '-mt-1.5'
        }`}
        animate={{
          transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
        }}
        transition={iconTransition}
      >
        <CaretDownIcon size={16} weight="regular" aria-hidden />
      </motion.span>
    </AriaButton>
  );
}

function HeaderActions({
  isOpen,
  isSearchOpen,
  isSearchRendered,
  isHeaderHidden,
  isMobileMenuOpen,
  prefersReducedMotion,
  onToggleMobileMenu,
  searchControl,
  actions,
  actionsInBar,
  barActions,
  languageControl,
  labels,
}: {
  isOpen: boolean;
  isSearchOpen: boolean;
  isSearchRendered: boolean;
  isHeaderHidden: boolean;
  isMobileMenuOpen: boolean;
  prefersReducedMotion: boolean | null;
  onToggleMobileMenu: () => void;
  searchControl?: ReactNode;
  actions?: ReactNode;
  actionsInBar: boolean;
  barActions?: ReactNode;
  languageControl?: ReactNode;
  labels: Pick<SiteHeaderLabels, 'menuOpen' | 'menuClose'>;
}) {
  const iconTransition = prefersReducedMotion
    ? { duration: 0 }
    : isMobileMenuOpen
      ? mobileMenuOpenTransition
      : mobileMenuCloseTransition;
  const hideChrome = isOpen || (isHeaderHidden && isSearchRendered);
  const inertChrome = isOpen || isSearchOpen || isSearchRendered || isHeaderHidden;

  return (
    <div className="ms-auto flex shrink-0 items-center gap-2">
      {searchControl ? (
        <div
          className={
            !actionsInBar && !isSearchRendered
              ? 'hidden'
              : !actionsInBar
                ? 'absolute size-0'
                : isOpen && !isSearchRendered
                  ? 'pointer-events-none opacity-0 transition-opacity duration-[140ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none max-sm:hidden'
                  : 'opacity-100 transition-opacity duration-[240ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none max-sm:hidden'
          }
          aria-hidden={(isOpen && !isSearchRendered) || undefined}
          inert={(isOpen && !isSearchRendered) || undefined}
        >
          {searchControl}
        </div>
      ) : null}
      <motion.div
        className="flex items-center gap-2"
        animate={{ opacity: hideChrome ? 0 : 1 }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : hideChrome
              ? chromeFadeOutTransition
              : fadeTransition
        }
        style={{ pointerEvents: inertChrome ? 'none' : 'auto' }}
        aria-hidden={inertChrome || undefined}
        inert={inertChrome || undefined}
      >
        {actionsInBar && actions ? (
          <ActionsInBarProvider value={actionsInBar}>
            <div className="hidden items-center gap-2 sm:flex">{actions}</div>
          </ActionsInBarProvider>
        ) : null}
        {barActions}
        {languageControl}
        <span className="min-[1121px]:hidden">
          <Button
            intent="secondary"
            appearance="transparent"
            size="md"
            iconOnly
            aria-label={isMobileMenuOpen ? labels.menuClose : labels.menuOpen}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-nav-menu"
            onPress={onToggleMobileMenu}
          >
            <span className="relative inline-grid size-4 place-items-center">
              <motion.span
                className="col-start-1 row-start-1 inline-flex"
                initial={false}
                animate={{ opacity: isMobileMenuOpen ? 0 : 1 }}
                transition={iconTransition}
                aria-hidden
              >
                <ListIcon size={16} weight="regular" />
              </motion.span>
              <motion.span
                className="col-start-1 row-start-1 inline-flex"
                initial={false}
                animate={{ opacity: isMobileMenuOpen ? 1 : 0 }}
                transition={iconTransition}
                aria-hidden
              >
                <XIcon size={16} weight="regular" />
              </motion.span>
            </span>
          </Button>
        </span>
      </motion.div>
    </div>
  );
}

/** Overlay flags the page shell uses to fade chrome and hide notices. */
export type SiteHeaderOverlayState = {
  /** App switcher is open (chrome fade). */
  switcherOpen: boolean;
  /** App switcher surface is still mounted during its exit (notice hide). */
  switcherRendered: boolean;
  /** Mobile menu is visible, including exit animation (chrome fade and notice hide). */
  mobileMenuVisible: boolean;
  /** Header search dialog is open. */
  searchOpen?: boolean;
  /** Header search dialog is still mounted during its exit morph. */
  searchRendered?: boolean;
};

/** Imperative controls for host adapters that coordinate search and other overlays. */
export type SiteHeaderHandle = {
  closeOverlays: () => void;
  /** Focus the logo trigger unless another control already owns focus. */
  focusLogo: () => void;
};

export type SiteHeaderProps = {
  /** Brand mark rendered inside the logo trigger. */
  logo: ReactNode;
  /** Optional site name shown beside the logo (ministry mode). */
  title?: string;
  /** Pathname used to reset scroll mode on navigation. */
  pathname: string;
  desktopNavItems: SiteHeaderNavItem[];
  mobileNavItems: SiteHeaderNavItem[];
  apps: SiteHeaderSwitcherItem[];
  sites?: SiteHeaderSwitcherItem[];
  labels: SiteHeaderLabels;
  languages: SiteHeaderLanguageOption[];
  language: string;
  onLanguageChange: (id: string) => void;
  colorScheme: SiteHeaderColorScheme;
  onColorSchemeChange: (scheme: SiteHeaderColorScheme) => void;
  /** Called when the user activates an in-app switcher tile. */
  onNavigate: (href: string) => void;
  /**
   * Target of the "skip to main content" link. Default `#main-content`, which
   * matches site-shell's `main`. Standalone hosts set `id` and `tabIndex={-1}` on their own `main`.
   */
  skipToMainHref?: string;
  /** Flag image URL for the official-website banner. */
  flagSrc: string;
  /** Optional header search trigger and morphing search dialog. */
  search?: SiteHeaderSearchConfig;
  /**
   * Application-owned bar actions (search, sign-in). Mounted in the bar from `sm`
   * (640px) up. Below `sm`, not mounted in the bar; mounted in the mobile menu
   * instead unless `mobileActions` is set. Each action mounts once. Fades while
   * overlays are open.
   */
  actions?: ReactNode;
  /**
   * Actions inside the mobile menu below `sm`. A React node closes the menu
   * when a button or link is activated. A function receives `{ closeMenu }`
   * and decides when to close. `null` shows no menu actions. Omit to reuse
   * `actions`.
   */
  mobileActions?: SiteHeaderMobileActions;
  /**
   * Compact controls such as notification and account triggers. Mounted in the
   * bar from `sm` (640px) up, after `actions` and before the mobile menu button.
   * Below `sm`, not mounted in the bar; mounted in the mobile menu instead.
   * Each control mounts once. Opening an account or notification sheet from the
   * menu closes the menu with that sheet. Other popup triggers keep the menu open.
   */
  barActions?: ReactNode;
  /**
   * Extra content in the mobile menu's bottom card, after `barActions`, below `sm`.
   * Not mounted in the bar. From `sm` up it is not rendered, so a control
   * that also lives in `barActions` is mounted once. Opening a sheet from this
   * content closes the menu with the sheet.
   */
  mobileMenuLeading?: ReactNode;
  /** Optional custom renderer for nav links (for example Next.js Link). */
  renderNavLink?: (
    item: SiteHeaderNavItem,
    className: string,
    children: ReactNode,
    options?: { onClick?: () => void },
  ) => ReactNode;
  className?: string;
  /** Default selected app-switcher tile. */
  defaultSelectedAppId?: string;
  /** Reports switcher and mobile-menu visibility for page-shell chrome coordination. */
  onOverlayChange?: (state: SiteHeaderOverlayState) => void;
  ref?: Ref<SiteHeaderHandle | null>;
};

export function SiteHeader({
  logo,
  title,
  pathname,
  desktopNavItems,
  mobileNavItems,
  apps,
  sites = [],
  labels,
  languages,
  language,
  onLanguageChange,
  colorScheme,
  onColorSchemeChange,
  onNavigate,
  skipToMainHref = DEFAULT_SKIP_TO_MAIN_HREF,
  flagSrc,
  search,
  actions,
  mobileActions,
  barActions,
  mobileMenuLeading,
  renderNavLink,
  className = '',
  defaultSelectedAppId,
  onOverlayChange,
  ref,
}: SiteHeaderProps) {
  const titleId = useId();
  const searchDialogId = useId();
  const surfaceRef = useRef<HTMLElement>(null);
  const bannerExitRef = useRef<HTMLDivElement>(null);
  const navRowRef = useRef<HTMLDivElement>(null);
  const restoreSearchFocusRef = useRef(false);
  const [barHeight, setBarHeight] = useState(HEADER_HEIGHT);
  const unrenderTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const expandTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetBannerTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const [openedFromFloating, setOpenedFromFloating] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isRendered, setIsRendered] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobileMenuVisible, setIsMobileMenuVisible] = useState(false);
  const [hasOwnedSheet, setHasOwnedSheet] = useState(false);
  const [sheetHandoffActive, setSheetHandoffActive] = useState(false);
  const [sheetActionsParked, setSheetActionsParked] = useState(false);
  const [mobileBarActionSlot, setMobileBarActionSlot] = useState<HTMLDivElement | null>(null);
  const [mobileLeadingActionSlot, setMobileLeadingActionSlot] = useState<HTMLDivElement | null>(
    null,
  );
  const ownedSheetsRef = useRef(new Set<HTMLDivElement>());
  const sheetHandoffActiveRef = useRef(false);
  const barAnchorRescueRef = useRef<(() => void) | null>(null);
  const leadingAnchorRescueRef = useRef<(() => void) | null>(null);
  const [uncontrolledSearchOpen, setUncontrolledSearchOpen] = useState(false);
  const isSearchControlled = search?.open !== undefined;
  const controlledSearchOpen = Boolean(search?.open);
  // A controlled host owns `open` for closing as well as opening: closing only asks the host through
  // `onOpenChange(false)`, and the dialog stays open until the host passes `open: false`.
  const isSearchOpen =
    Boolean(search) && (isSearchControlled ? controlledSearchOpen : uncontrolledSearchOpen);
  const searchOpenRef = useRef(isSearchOpen);
  useLayoutEffect(() => {
    searchOpenRef.current = isSearchOpen;
  }, [isSearchOpen]);
  const [isSearchRendered, setIsSearchRendered] = useState(isSearchOpen);
  const { mode: scrollMode, floatingMotion } = useHeaderScrollMode(
    pathname,
    surfaceRef,
    bannerExitRef,
    barHeight,
    isOpen || isMobileMenuVisible || hasOwnedSheet || isSearchOpen || isSearchRendered,
  );
  // Keyboard-shortcut (instant) mode for the current open, and separately for the current close, so a
  // close the host declines never flips the still-open dialog into instant mode.
  const [isSearchInstant, setIsSearchInstant] = useState(false);
  const [isSearchCloseInstant, setIsSearchCloseInstant] = useState(false);
  const [uncontrolledSearchQuery, setUncontrolledSearchQuery] = useState('');
  const isSearchQueryControlled = search?.query !== undefined;
  const searchQuery = isSearchQueryControlled ? (search?.query ?? '') : uncontrolledSearchQuery;
  const [officialBannerExpanded, setOfficialBannerExpanded] = useState(false);
  const [officialBannerDetailsHeight, setOfficialBannerDetailsHeight] = useState(0);
  const [isOfficialBannerResizing, setIsOfficialBannerResizing] = useState(false);
  const [menuPathname, setMenuPathname] = useState(pathname);
  const [navSearchDismissSeq, setNavSearchDismissSeq] = useState(0);
  const lastNavSearchDismissSeqRef = useRef(0);

  if (isSearchOpen && !isSearchRendered && pathname === menuPathname) {
    setIsSearchRendered(true);
  }
  if (!search && isSearchRendered) {
    setIsSearchRendered(false);
  }

  useLayoutEffect(() => {
    const row = navRowRef.current;
    if (!row) return;
    const update = () => {
      const next = row.offsetHeight;
      setBarHeight((current) => (current === next ? current : next));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(row);
    return () => observer.disconnect();
  }, []);

  // Close the mobile menu and search dialog when the application navigates.
  if (pathname !== menuPathname) {
    setMenuPathname(pathname);
    if (isMobileMenuOpen || isMobileMenuVisible) {
      setIsMobileMenuOpen(false);
      setIsMobileMenuVisible(false);
    }
    if (isSearchOpen || isSearchRendered) {
      setNavSearchDismissSeq((seq) => seq + 1);
      setIsSearchInstant(false);
      if (isSearchControlled) {
        // Ask the host (effect below). If it closes, the exit is immediate on the new page.
        setIsSearchCloseInstant(true);
      } else {
        setIsSearchRendered(false);
        setIsSearchCloseInstant(false);
        setUncontrolledSearchOpen(false);
      }
    }
    if (!isSearchQueryControlled && uncontrolledSearchQuery !== '') {
      setUncontrolledSearchQuery('');
    }
  }

  // Collapse the official banner once the header leaves the page-top stack.
  if (scrollMode !== 'top' && officialBannerExpanded) {
    setOfficialBannerExpanded(false);
  }

  const isChromeHidden = isOpen || isMobileMenuVisible;
  const overlaysOpen = isOpen || isMobileMenuVisible;
  const floatingLayout = scrollMode === 'floating' || scrollMode === 'hidden';
  const showFloatingChrome = floatingLayout && !overlaysOpen;
  const isHeaderHidden = (scrollMode === 'hidden' || scrollMode === 'hidden-top') && !overlaysOpen;
  const isDockingAtTop =
    scrollMode === 'top' && !isHeaderHidden && !isRendered && !isMobileMenuVisible;
  const anchorExpandedSurfaceToStart = isRendered && !openedFromFloating;
  const officialBannerHidden = floatingLayout || isOpen || isMobileMenuOpen;
  const officialBannerHeight =
    OFFICIAL_BANNER_COLLAPSED_HEIGHT + (officialBannerExpanded ? officialBannerDetailsHeight : 0);
  const headerTopOffset =
    !isExpanded && !floatingLayout ? (isMobileMenuOpen ? 0 : officialBannerHeight + 4) : undefined;
  const layoutSpacerHeight = officialBannerHeight + 4 + barHeight;
  const selectedTheme = themeOptionFromScheme(colorScheme);
  // Matches Tailwind's `sm` breakpoint. The bar and the mobile menu never both render
  // `actions` or `barActions`.
  // CSS hides the server-rendered actions on narrow screens before hydration.
  const actionsInBar = useMinWidthMatch(ACTIONS_IN_BAR_QUERY, true);
  const desktopNav = useMinWidthMatch(DESKTOP_NAV_QUERY);
  if (desktopNav && isMobileMenuVisible) {
    setIsMobileMenuOpen(false);
    setIsMobileMenuVisible(false);
  }

  const geometryTransition =
    (isOpen || isRendered) && !prefersReducedMotion
      ? surfaceGeometryTransitionFor(isOpen)
      : undefined;
  const chromeTransition =
    (isOpen || isRendered) && !prefersReducedMotion
      ? surfaceChromeTransitionFor(isOpen)
      : undefined;
  const surfaceDockingTransition =
    isDockingAtTop && !prefersReducedMotion
      ? [
          `top ${HEADER_DOCK_MS}ms ${EASE_DRAWER_CSS}`,
          `width ${HEADER_DOCK_MS}ms ${EASE_DRAWER_CSS}`,
          `max-width ${HEADER_DOCK_MS}ms ${EASE_DRAWER_CSS}`,
          `border-radius ${HEADER_DOCK_MS}ms ${EASE_DRAWER_CSS}`,
        ].join(', ')
      : undefined;
  const surfaceDockingChromeTransition =
    isDockingAtTop && !prefersReducedMotion
      ? [
          `background-color ${HEADER_DOCK_MS}ms ${EASE_DRAWER_CSS}`,
          `box-shadow ${HEADER_DOCK_MS}ms ${EASE_DRAWER_CSS}`,
          `backdrop-filter ${HEADER_DOCK_MS}ms ${EASE_DRAWER_CSS}`,
        ].join(', ')
      : undefined;
  const navRowTransition =
    (isOpen || isRendered) && !prefersReducedMotion
      ? [
          `padding-inline ${isOpen ? EXPAND_MS : COLLAPSE_MS}ms ${EASE_DRAWER_CSS}`,
          `gap ${isOpen ? EXPAND_MS : COLLAPSE_MS}ms ${EASE_DRAWER_CSS}`,
        ].join(', ')
      : isDockingAtTop && !prefersReducedMotion
        ? [
            `padding-inline ${HEADER_DOCK_MS}ms ${EASE_DRAWER_CSS}`,
            `gap ${HEADER_DOCK_MS}ms ${EASE_DRAWER_CSS}`,
          ].join(', ')
        : undefined;
  const headerTopTransition =
    !prefersReducedMotion && !isExpanded && !floatingLayout && !isOpen && !isRendered
      ? `top ${isOfficialBannerResizing ? COLLAPSE_MS : OFFICIAL_BANNER_MS}ms ${EASE_DRAWER_CSS}`
      : undefined;
  const layoutSpacerTransition =
    prefersReducedMotion || isOpen || isRendered
      ? undefined
      : `height ${isOfficialBannerResizing ? COLLAPSE_MS : OFFICIAL_BANNER_MS}ms ${EASE_DRAWER_CSS}`;

  const clearUnrenderTimeout = useCallback(() => {
    if (unrenderTimeoutRef.current == null) return;
    clearTimeout(unrenderTimeoutRef.current);
    unrenderTimeoutRef.current = null;
  }, []);

  const clearPendingBannerTimers = useCallback(() => {
    if (expandTimeoutRef.current != null) {
      clearTimeout(expandTimeoutRef.current);
      expandTimeoutRef.current = null;
    }
    if (resetBannerTimeoutRef.current != null) {
      clearTimeout(resetBannerTimeoutRef.current);
      resetBannerTimeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearUnrenderTimeout();
      clearPendingBannerTimers();
    };
  }, [clearPendingBannerTimers, clearUnrenderTimeout]);

  const focusSearchTrigger = useCallback(() => {
    // Never pull focus out of a dialog that is still open (a controlled host may decline a close).
    if (searchOpenRef.current) return;
    const active = document.activeElement;
    // Scope to the search control root, not the morph overlay: the overlay's marker attribute is
    // removed once the close finishes, so a focused suggestion would no longer look "inside" it.
    if (
      !active ||
      active === document.body ||
      active.closest('[data-header-search-trigger]') !== null
    ) {
      const trigger = surfaceRef.current?.querySelector<HTMLElement>(
        '[data-header-search-trigger-button]',
      );
      const target = trigger?.getClientRects().length
        ? trigger
        : surfaceRef.current?.querySelector<HTMLElement>('[aria-controls="mobile-nav-menu"]');
      target?.focus({ preventScroll: true });
    }
  }, []);

  const handleSearchQueryChange = useCallback(
    (next: string) => {
      if (!isSearchQueryControlled) {
        setUncontrolledSearchQuery(next);
      }
      search?.onQueryChange?.(next);
    },
    [isSearchQueryControlled, search],
  );

  const closeSearch = useCallback(
    (options?: { restoreFocus?: boolean; instant?: boolean }) => {
      if (!isSearchOpen && !isSearchRendered) return;
      const instantClose = Boolean(options?.instant);
      restoreSearchFocusRef.current = options?.restoreFocus !== false;
      setIsSearchCloseInstant(instantClose);
      // Uncontrolled search closes itself. Controlled search only asks the host: the dialog's exit
      // path (morph completion, or the immediate instant-close path) runs once `open` is false.
      if (!isSearchControlled) {
        setUncontrolledSearchOpen(false);
      }
      search?.onOpenChange?.(false);
      if (instantClose || isSearchControlled) {
        requestAnimationFrame(() => {
          if (searchOpenRef.current) {
            // The host kept `open` true, so the dialog stays open and the close request is dropped.
            setIsSearchCloseInstant(false);
            return;
          }
          if (instantClose && restoreSearchFocusRef.current) {
            restoreSearchFocusRef.current = false;
            focusSearchTrigger();
          }
        });
      }
    },
    [focusSearchTrigger, isSearchControlled, isSearchOpen, isSearchRendered, search],
  );

  const handleSearchClose = useCallback(() => closeSearch(), [closeSearch]);
  // Stable identity matters: the search control's exit effect depends on it, and an unstable
  // reference would restart the morph and its fallback timer on every host re-render.
  const handleSearchExitComplete = useCallback(() => {
    setIsSearchRendered(false);
    setIsSearchInstant(false);
    setIsSearchCloseInstant(false);
    if (restoreSearchFocusRef.current) {
      restoreSearchFocusRef.current = false;
      requestAnimationFrame(() => focusSearchTrigger());
    }
  }, [focusSearchTrigger]);

  // Notify search hosts and restore focus when client-side navigation dismisses
  // search without firing cross-component callbacks during render.
  useEffect(() => {
    if (navSearchDismissSeq === lastNavSearchDismissSeqRef.current) return;
    lastNavSearchDismissSeqRef.current = navSearchDismissSeq;
    search?.onOpenChange?.(false);
    requestAnimationFrame(() => {
      if (searchOpenRef.current) {
        // A controlled host kept search open across the navigation: drop the instant-close request.
        setIsSearchCloseInstant(false);
        return;
      }
      focusSearchTrigger();
    });
  }, [focusSearchTrigger, navSearchDismissSeq, search]);

  const openMenu = useCallback(() => {
    clearUnrenderTimeout();
    clearPendingBannerTimers();
    closeSearch({ restoreFocus: false, instant: true });
    const bannerWasExpanded = officialBannerExpanded;
    setOpenedFromFloating(floatingLayout);
    setIsMobileMenuOpen(false);
    setIsMobileMenuVisible(false);
    setIsRendered(true);
    setIsOpen(true);

    if (prefersReducedMotion) {
      setOfficialBannerExpanded(false);
      setIsExpanded(true);
      return;
    }

    if (bannerWasExpanded) {
      expandTimeoutRef.current = setTimeout(() => {
        expandTimeoutRef.current = null;
        setIsExpanded(true);
      }, BANNER_EXPANDED_EXIT_LEAD_MS);
      resetBannerTimeoutRef.current = setTimeout(() => {
        resetBannerTimeoutRef.current = null;
        setOfficialBannerExpanded(false);
      }, BANNER_EXPANDED_RESET_MS);
      return;
    }

    setIsExpanded(true);
  }, [
    clearPendingBannerTimers,
    clearUnrenderTimeout,
    closeSearch,
    floatingLayout,
    officialBannerExpanded,
    prefersReducedMotion,
  ]);

  const focusLogo = useCallback(() => {
    const active = document.activeElement;
    if (!active || active === document.body || surfaceRef.current?.contains(active)) {
      surfaceRef.current
        ?.querySelector<HTMLElement>('[data-header-logo]')
        ?.focus({ preventScroll: true });
    }
  }, []);

  const closeMenu = useCallback(() => {
    clearPendingBannerTimers();
    focusLogo();
    const wasExpanded = isExpanded;
    setIsExpanded(false);
    setIsOpen(false);
    if (prefersReducedMotion || !wasExpanded) {
      clearUnrenderTimeout();
      setIsRendered(false);
      return;
    }
    clearUnrenderTimeout();
    // Fallback if the surface never emits transitionend (some headless runs).
    unrenderTimeoutRef.current = setTimeout(() => {
      unrenderTimeoutRef.current = null;
      setIsRendered(false);
    }, COLLAPSE_MS + 50);
  }, [clearPendingBannerTimers, clearUnrenderTimeout, focusLogo, isExpanded, prefersReducedMotion]);

  const openSearch = useCallback(
    (options?: { instant?: boolean }) => {
      if (!search) return;
      if (isOpen || isRendered) {
        closeMenu();
      }
      setIsMobileMenuOpen(false);
      setIsMobileMenuVisible(false);
      setIsSearchInstant(Boolean(options?.instant));
      setIsSearchCloseInstant(false);
      if (!isSearchControlled) {
        setUncontrolledSearchOpen(true);
        setIsSearchRendered(true);
      }
      // Controlled: the render sync mounts the dialog once the host confirms `open`, so a host that
      // declines or delays the request never leaves a closed dialog mounted (scroll lock, inert).
      search.onOpenChange?.(true);
    },
    [closeMenu, isOpen, isRendered, isSearchControlled, search],
  );
  const handleSearchOpen = useCallback(() => openSearch(), [openSearch]);

  const closeMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(false);
  }, []);

  // When the mobile menu closes, return focus to its trigger or the logo at desktop width.
  // If an action moved focus elsewhere (for example into a dialog), leave focus there.
  const wasMobileMenuOpenRef = useRef(false);
  useEffect(() => {
    const wasOpen = wasMobileMenuOpenRef.current;
    wasMobileMenuOpenRef.current = isMobileMenuOpen;
    if (!wasOpen || isMobileMenuOpen || sheetHandoffActive) return;
    const active = document.activeElement;
    const focusLost = !active || active === document.body;
    const focusInMenu = Boolean(
      active &&
      (document.getElementById('mobile-nav-menu')?.contains(active) ||
        active.closest('[data-sheet-action-park], [aria-controls="mobile-nav-menu"]')),
    );
    if (!focusLost && !focusInMenu) return;
    surfaceRef.current
      ?.querySelector<HTMLElement>(
        desktopNav ? '[data-header-logo]' : '[aria-controls="mobile-nav-menu"]',
      )
      ?.focus({ preventScroll: true });
  }, [desktopNav, isMobileMenuOpen, sheetHandoffActive]);

  const actionsInBarRef = useRef(actionsInBar);
  const isMobileMenuVisibleRef = useRef(isMobileMenuVisible);
  const prefersReducedMotionRef = useRef(prefersReducedMotion);
  useLayoutEffect(() => {
    actionsInBarRef.current = actionsInBar;
    isMobileMenuVisibleRef.current = isMobileMenuVisible;
    prefersReducedMotionRef.current = prefersReducedMotion;
  }, [actionsInBar, isMobileMenuVisible, prefersReducedMotion]);

  // Scope sheet handoff exclusively to Veli Sheet overlays opened from controls rendered
  // inside SiteHeader's barActions / mobileMenuLeading via React Aria's ModalContext.
  const handleOwnedSheetRef = useCallback((overlay: HTMLDivElement | null) => {
    if (!overlay || !overlay.classList.contains('veli-sheet-overlay')) return;

    ownedSheetsRef.current.add(overlay);
    setHasOwnedSheet(true);

    const startedFromMenu = !actionsInBarRef.current && isMobileMenuVisibleRef.current;
    if (startedFromMenu) {
      sheetHandoffActiveRef.current = true;
      setSheetHandoffActive(true);

      if (!prefersReducedMotionRef.current) {
        startBottomSheetAtEdge(overlay);
      }
    }

    return () => {
      ownedSheetsRef.current.delete(overlay);
      if (ownedSheetsRef.current.size > 0) return;

      const hadHandoff = sheetHandoffActiveRef.current;
      sheetHandoffActiveRef.current = false;
      setHasOwnedSheet(false);
      setSheetHandoffActive(false);
      setSheetActionsParked(false);

      if (hadHandoff) {
        // If dismissed before SHEET_MENU_YIELD_MS completes, keep the menu closed instead of
        // letting it animate back open.
        setIsMobileMenuOpen(false);
        setIsMobileMenuVisible(false);
      }

      if (hadHandoff || !actionsInBarRef.current) {
        requestAnimationFrame(() => {
          if (actionsInBarRef.current) return;
          const active = document.activeElement;
          const focusLost =
            !active ||
            active === document.body ||
            Boolean(active.closest('#mobile-nav-menu, [data-sheet-action-park]'));
          if (!focusLost) return;
          surfaceRef.current
            ?.querySelector<HTMLElement>('[aria-controls="mobile-nav-menu"]')
            ?.focus({ preventScroll: true });
        });
      }
    };
  }, []);

  const ownedSheetModalContext = useMemo(
    () => ({ ref: handleOwnedSheetRef }),
    [handleOwnedSheetRef],
  );

  const handleMobileBarActionSlotRef = useCallback((node: HTMLDivElement | null) => {
    if (!node) barAnchorRescueRef.current?.();
    setMobileBarActionSlot(node);
  }, []);

  const handleMobileLeadingActionSlotRef = useCallback((node: HTMLDivElement | null) => {
    if (!node) leadingAnchorRescueRef.current?.();
    setMobileLeadingActionSlot(node);
  }, []);

  // Below `sm`, the menu holds the account and notification controls during the handoff.
  const sheetHeld = sheetHandoffActive && !actionsInBar;

  useEffect(() => {
    if (!sheetHandoffActive || !isMobileMenuOpen || sheetActionsParked) return;
    let unmount: number | undefined;
    const delay = prefersReducedMotion || actionsInBar ? 0 : SHEET_MENU_YIELD_MS;
    const park = window.setTimeout(() => {
      // The parked commit moves the controls to their hidden home. Unmount the menu after
      // it, so the sheet's trigger never leaves the document.
      setSheetActionsParked(true);
      unmount = window.setTimeout(() => setIsMobileMenuOpen(false), 0);
    }, delay);
    return () => {
      window.clearTimeout(park);
      if (unmount) window.clearTimeout(unmount);
    };
  }, [
    actionsInBar,
    isMobileMenuOpen,
    prefersReducedMotion,
    sheetActionsParked,
    sheetHandoffActive,
  ]);

  const closeOverlays = useCallback(() => {
    closeMenu();
    closeMobileMenu();
    closeSearch({ restoreFocus: false, instant: true });
  }, [closeMenu, closeMobileMenu, closeSearch]);

  useImperativeHandle(
    ref,
    () => ({
      closeOverlays,
      focusLogo,
    }),
    [closeOverlays, focusLogo],
  );

  useEffect(() => {
    onOverlayChange?.({
      switcherOpen: isOpen,
      switcherRendered: isRendered,
      mobileMenuVisible: isMobileMenuVisible,
      searchOpen: isSearchOpen,
      searchRendered: isSearchRendered,
    });
  }, [isOpen, isRendered, isMobileMenuVisible, isSearchOpen, isSearchRendered, onOverlayChange]);

  const toggleMobileMenu = useCallback(() => {
    setIsMobileMenuOpen((open) => {
      if (open) {
        return false;
      }
      closeMenu();
      closeSearch({ restoreFocus: false, instant: true });
      setOfficialBannerExpanded(false);
      setIsMobileMenuVisible(true);
      return true;
    });
  }, [closeMenu, closeSearch]);

  const onSurfaceTransitionEnd = useCallback(
    (event: TransitionEvent<HTMLElement>) => {
      if (event.target !== event.currentTarget) return;
      if (event.propertyName !== 'height') return;
      if (!isExpanded) {
        clearUnrenderTimeout();
        setIsRendered(false);
        focusLogo();
      }
    },
    [clearUnrenderTimeout, focusLogo, isExpanded],
  );

  const isScrollLocked =
    isOpen || isMobileMenuVisible || sheetHeld || isSearchOpen || isSearchRendered;

  useEffect(() => {
    if (!isScrollLocked) return;

    const scrollbarWidth = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      const computedPaddingRight = parseFloat(getComputedStyle(document.body).paddingRight) || 0;
      document.body.style.paddingRight = `${computedPaddingRight + scrollbarWidth}px`;
      document.documentElement.style.setProperty(
        '--veli-header-scrollbar-gap',
        `${scrollbarWidth}px`,
      );
    }

    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
      document.documentElement.style.removeProperty('--veli-header-scrollbar-gap');
    };
  }, [isScrollLocked]);

  useEffect(() => {
    if (!isScrollLocked) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (isSearchOpen || isSearchRendered) closeSearch({ instant: true });
      else if (isOpen) closeMenu();
      else if (isMobileMenuOpen && !hasOwnedSheet) closeMobileMenu();
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [
    isScrollLocked,
    isOpen,
    isMobileMenuOpen,
    hasOwnedSheet,
    isSearchOpen,
    isSearchRendered,
    closeMenu,
    closeMobileMenu,
    closeSearch,
  ]);

  useEffect(() => {
    if (!search || search.shortcut === false) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || (!event.metaKey && !event.ctrlKey) || event.altKey) {
        return;
      }
      if (isSearchOpen) {
        event.preventDefault();
        closeSearch({ instant: true });
        return;
      }
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      openSearch({ instant: true });
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [closeSearch, isSearchOpen, openSearch, search]);

  useEffect(() => {
    if (isExpanded) {
      surfaceRef.current?.focus({ preventScroll: true });
    }
  }, [isExpanded]);

  useEffect(() => {
    if (!overlaysOpen) return;
    for (const el of [surfaceRef.current, bannerExitRef.current]) {
      el?.style.removeProperty('transform');
    }
  }, [overlaysOpen]);

  const updateOfficialBannerDetailsHeight = useCallback((height: number) => {
    setOfficialBannerDetailsHeight(height);
  }, []);

  const onThemeChange = useCallback(
    (option: SiteHeaderThemeOption) => {
      onColorSchemeChange(schemeFromThemeOption(option));
    },
    [onColorSchemeChange],
  );

  // Figma docked bar: 32px page inset; 40px gap for wordmark, 32px when a title is present.
  const navRowPadding = isExpanded
    ? 'gap-2 px-6 xl:px-12'
    : floatingLayout
      ? 'gap-2 ps-2 pe-2 min-[1121px]:gap-8 min-[1121px]:ps-6 min-[1121px]:pe-3.5'
      : title
        ? 'gap-2 px-4 min-[1121px]:gap-8 min-[1121px]:px-8'
        : 'gap-2 px-4 min-[1121px]:gap-10 min-[1121px]:px-8';

  return (
    <div className={`relative ${className}`}>
      <SkipToMainLink
        href={skipToMainHref}
        label={labels.skipToMain}
        hidden={overlaysOpen || isSearchOpen || isSearchRendered}
      />
      <div
        ref={bannerExitRef}
        className="fixed inset-x-0 top-0 z-50"
        style={{ paddingRight: 'var(--veli-header-scrollbar-gap, 0px)' }}
        inert={isSearchOpen || isSearchRendered || undefined}
        aria-hidden={isSearchOpen || isSearchRendered || undefined}
      >
        <OfficialWebsiteBanner
          expanded={officialBannerExpanded}
          hidden={officialBannerHidden}
          flagSrc={flagSrc}
          languages={languages}
          language={language}
          onLanguageChange={onLanguageChange}
          labels={labels}
          onDetailsHeightChange={updateOfficialBannerDetailsHeight}
          onResizeAnimationComplete={() => setIsOfficialBannerResizing(false)}
          onToggle={() => {
            setIsOfficialBannerResizing(true);
            setOfficialBannerExpanded((expanded) => !expanded);
          }}
          prefersReducedMotion={prefersReducedMotion}
        />
      </div>

      {isRendered ? (
        <motion.div
          className="bg-secondary-subtle/80 fixed inset-0 z-40 p-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: isExpanded ? 1 : 0 }}
          transition={prefersReducedMotion ? { duration: 0 } : fadeTransition}
          onClick={closeMenu}
          aria-hidden
        />
      ) : null}

      <header
        ref={surfaceRef}
        data-header-surface=""
        tabIndex={isExpanded ? -1 : undefined}
        role={isExpanded ? 'dialog' : undefined}
        aria-modal={isExpanded || undefined}
        aria-labelledby={isExpanded ? titleId : undefined}
        inert={(isHeaderHidden && !isSearchOpen && !isSearchRendered) || undefined}
        aria-hidden={(isHeaderHidden && !isSearchOpen && !isSearchRendered) || undefined}
        onTransitionEnd={onSurfaceTransitionEnd}
        className={[
          'fixed inset-x-0 mx-auto flex flex-col outline-none motion-reduce:transition-none',
          (isExpanded || isRendered) && !isSearchOpen && !isSearchRendered
            ? 'overflow-hidden'
            : 'overflow-visible',
          isSearchOpen || isSearchRendered
            ? 'z-70'
            : isOpen || isRendered || isMobileMenuVisible
              ? 'z-60'
              : 'z-40',
          isExpanded
            ? openedFromFloating
              ? 'top-2 h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-[1464px] lg:top-4 lg:h-[calc(100dvh-1.5rem)] lg:w-[calc(100%-4rem)]'
              : 'top-2 h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-[1496px]'
            : floatingLayout
              ? 'top-2 w-[calc(100%-1rem)] max-w-[1464px] lg:top-4 lg:w-[calc(100%-4rem)]'
              : 'top-0 w-full max-w-[100vw]',
          isExpanded ? 'rounded-[24px]' : floatingLayout ? 'rounded-[36px]' : 'rounded-none',
          isHeaderHidden && !isSearchOpen && !isSearchRendered
            ? floatingLayout
              ? 'pointer-events-none -translate-y-1 opacity-0'
              : 'pointer-events-none'
            : 'opacity-100',
          !isOpen &&
          !isRendered &&
          !isSearchOpen &&
          !isSearchRendered &&
          floatingLayout &&
          floatingMotion
            ? 'transition-[transform,opacity] duration-[160ms] ease-[cubic-bezier(0.23,1,0.32,1)]'
            : '',
        ]
          .filter(Boolean)
          .join(' ')}
        style={{
          ...(anchorExpandedSurfaceToStart
            ? {
                insetInlineStart: isExpanded ? '0.5rem' : 0,
                insetInlineEnd: 'auto',
              }
            : {
                left: 0,
                right: floatingLayout && !isExpanded ? 'var(--veli-header-scrollbar-gap, 0px)' : 0,
              }),
          marginInline: anchorExpandedSurfaceToStart ? 0 : 'auto',
          paddingTop: isExpanded ? OPEN_PAD_TOP : 0,
          paddingRight:
            !floatingLayout && !isExpanded ? 'var(--veli-header-scrollbar-gap, 0px)' : undefined,
          top: headerTopOffset,
          height: isExpanded ? undefined : barHeight,
          transition: geometryTransition ?? surfaceDockingTransition ?? headerTopTransition,
        }}
      >
        {/* Background & floating blur live on a dedicated underlay so <header> never traps position:fixed search layers. */}
        <span
          aria-hidden
          className={[
            'pointer-events-none absolute inset-0 -z-1 rounded-[inherit]',
            isExpanded
              ? 'shadow-[0_24px_64px_var(--veli-color-effects-shadow-depth-200)]'
              : showFloatingChrome
                ? 'shadow-lg'
                : 'shadow-none',
            showFloatingChrome && !isExpanded
              ? 'bg-surface-raised/90 backdrop-blur-[18px]'
              : 'bg-surface-raised',
            isHeaderHidden && (isSearchOpen || isSearchRendered) ? 'opacity-0' : 'opacity-100',
          ].join(' ')}
          style={{ transition: chromeTransition ?? surfaceDockingChromeTransition }}
        />

        <div
          ref={navRowRef}
          className={`flex min-h-[72px] shrink-0 items-center ${navRowPadding}`}
          style={{ transition: navRowTransition }}
        >
          <div
            className={`contents ${isHeaderHidden && (isSearchOpen || isSearchRendered) ? '[&>*]:pointer-events-none [&>*]:opacity-0' : ''}`}
            inert={isSearchOpen || isSearchRendered || isHeaderHidden || undefined}
            aria-hidden={isSearchOpen || isSearchRendered || isHeaderHidden || undefined}
          >
            <HeaderLogoButton
              logo={logo}
              title={title}
              isOpen={isOpen}
              isExpanded={isExpanded}
              isFloating={floatingLayout && !isExpanded}
              titleId={titleId}
              prefersReducedMotion={prefersReducedMotion}
              openLabel={labels.openAppSwitcher}
              closeLabel={labels.closeAppSwitcher}
              onOpen={openMenu}
              onClose={closeMenu}
              onHoverStart={() => {}}
              onHoverEnd={() => {}}
            />

            <DesktopNav
              navItems={desktopNavItems}
              hidden={isChromeHidden}
              prefersReducedMotion={prefersReducedMotion}
              primaryNavLabel={labels.primaryNav}
              renderLink={renderNavLink}
            />
          </div>

          <HeaderActions
            isOpen={isOpen}
            isSearchOpen={isSearchOpen}
            isSearchRendered={isSearchRendered}
            isHeaderHidden={isHeaderHidden}
            isMobileMenuOpen={isMobileMenuOpen && !sheetHandoffActive}
            prefersReducedMotion={prefersReducedMotion}
            onToggleMobileMenu={toggleMobileMenu}
            searchControl={
              search ? (
                <HeaderSearchControl
                  dialogId={searchDialogId}
                  open={isSearchOpen}
                  rendered={isSearchRendered}
                  instant={isSearchOpen ? isSearchInstant : isSearchCloseInstant}
                  triggerHidden={isHeaderHidden || !actionsInBar}
                  shortcutEnabled={search.shortcut !== false}
                  search={search}
                  query={searchQuery}
                  onQueryChange={handleSearchQueryChange}
                  onOpen={handleSearchOpen}
                  onClose={handleSearchClose}
                  onExitComplete={handleSearchExitComplete}
                  prefersReducedMotion={prefersReducedMotion}
                />
              ) : null
            }
            actions={actions}
            actionsInBar={actionsInBar}
            languageControl={
              !desktopNav && floatingLayout && !overlaysOpen && languages.length >= 2 ? (
                <HeaderLanguageMenu
                  variant={languages.length === 2 ? 'banner' : 'icon'}
                  languages={languages}
                  language={language}
                  onLanguageChange={onLanguageChange}
                  labels={labels}
                />
              ) : null
            }
            barActions={
              barActions ? (
                <ActionsInBarProvider value={actionsInBar}>
                  <PersistentActionAnchor
                    slot={mobileBarActionSlot}
                    parked={actionsInBar || !isMobileMenuVisible || sheetActionsParked}
                    rescueRef={barAnchorRescueRef}
                    showInBar
                  >
                    <ModalContext.Provider value={ownedSheetModalContext}>
                      <ClosingMenuActions
                        onClose={closeMobileMenu}
                        enabled={!actionsInBar && isMobileMenuOpen && !sheetHandoffActive}
                        className="contents"
                      >
                        {barActions}
                      </ClosingMenuActions>
                    </ModalContext.Provider>
                  </PersistentActionAnchor>
                </ActionsInBarProvider>
              ) : null
            }
            labels={labels}
          />
        </div>

        {isRendered ? (
          <motion.div
            className="flex min-h-0 flex-1 flex-col"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            animate={
              prefersReducedMotion
                ? { opacity: isExpanded ? 1 : 0 }
                : {
                    opacity: isExpanded ? 1 : 0,
                    y: isExpanded ? 0 : -8,
                  }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : isExpanded
                  ? {
                      ...fadeTransition,
                      duration: DURATION.switcherContentEnter,
                      delay: 0.14,
                    }
                  : {
                      duration: DURATION.switcherContentExit,
                      ease: EASE_OUT,
                      delay: 0,
                    }
            }
            style={{ pointerEvents: isExpanded ? 'auto' : 'none' }}
            aria-hidden={!isExpanded || undefined}
            inert={!isExpanded || undefined}
          >
            <AppSwitcher
              titleId={titleId}
              onClose={closeMenu}
              apps={apps}
              sites={sites}
              labels={labels}
              language={language}
              onNavigate={onNavigate}
              defaultSelectedId={defaultSelectedAppId}
            />
          </motion.div>
        ) : null}
      </header>

      <div
        className="shrink-0"
        style={{
          height: layoutSpacerHeight,
          transition: layoutSpacerTransition,
        }}
        aria-hidden
      />

      <ActionsInBarProvider value={actionsInBar}>
        {!actionsInBar && (isMobileMenuVisible || sheetHandoffActive) && mobileMenuLeading ? (
          <PersistentActionAnchor
            slot={mobileLeadingActionSlot}
            parked={sheetActionsParked}
            rescueRef={leadingAnchorRescueRef}
          >
            <ModalContext.Provider value={ownedSheetModalContext}>
              <ClosingMenuActions
                onClose={closeMobileMenu}
                enabled={isMobileMenuOpen && !sheetHandoffActive}
                className="contents"
              >
                {mobileMenuLeading}
              </ClosingMenuActions>
            </ModalContext.Provider>
          </PersistentActionAnchor>
        ) : null}
        <MobileNavPanel
          navItems={mobileNavItems}
          open={isMobileMenuOpen}
          headerHeight={barHeight}
          selectedTheme={selectedTheme}
          prefersReducedMotion={prefersReducedMotion}
          onClose={closeMobileMenu}
          onExitComplete={() => setIsMobileMenuVisible(false)}
          onThemeChange={onThemeChange}
          labels={labels}
          renderLink={renderNavLink}
          actions={actions}
          mobileActions={mobileActions}
          hasBarActions={!actionsInBar && Boolean(barActions)}
          barActionSlotRef={handleMobileBarActionSlotRef}
          hasLeadingActions={!actionsInBar && Boolean(mobileMenuLeading)}
          leadingActionSlotRef={handleMobileLeadingActionSlotRef}
          yieldToSheet={sheetHandoffActive && isMobileMenuOpen}
          searchAction={
            search && !actionsInBar ? (
              <Button
                intent="secondary"
                appearance="transparent"
                size="md"
                aria-label={search.label ?? 'Search'}
                aria-haspopup="dialog"
                onPress={handleSearchOpen}
                className="h-auto w-full justify-center p-4 data-[pressed]:scale-100 [&>span]:px-0 [&>span:has(>svg)]:gap-2 [&>span>svg]:mx-0"
              >
                <MagnifyingGlassIcon aria-hidden size={16} weight="bold" />
                {search.placeholder ?? search.label ?? 'Search'}
              </Button>
            ) : null
          }
        />
      </ActionsInBarProvider>
    </div>
  );
}

// Re-export language menu for apps that want it outside the header actions slot.
export { HeaderLanguageMenu };
export { ACTIONS_IN_BAR_QUERY, useMinWidthMatch } from './use-min-width-match';

/** Sign-in action for the header's `actions` slot. */
export function SiteHeaderSignInButton({
  label,
  ...buttonProps
}: { label: string } & Pick<ButtonProps, 'onPress' | 'isDisabled' | 'isPending'>) {
  const headerActionsInBar = useContext(ActionsInBarContext);
  const standaloneActionsInBar = useMinWidthMatch(
    headerActionsInBar === null ? ACTIONS_IN_BAR_QUERY : null,
  );
  const actionsInBar = headerActionsInBar ?? standaloneActionsInBar;

  return (
    <Button
      {...buttonProps}
      intent="accent"
      appearance="fill"
      size={actionsInBar ? 'md' : 'lg'}
      className={actionsInBar ? undefined : 'w-full rounded-4xl data-[pressed]:scale-100'}
    >
      {label}
    </Button>
  );
}
