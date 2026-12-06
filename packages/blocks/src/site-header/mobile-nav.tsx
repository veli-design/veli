'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ButtonContext, LinkContext, type PressEvent } from 'react-aria-components';
import { Divider } from '@veli-design/react/divider';

import {
  HeaderLanguageMenu,
  ThemeSegmentedControl,
  type SiteHeaderLanguageOption,
  type SiteHeaderThemeOption,
} from './header-controls';
import {
  DURATION,
  mobileMenuCloseTransition,
  mobileMenuOpenTransition,
  navItemEntranceTransition,
  sheetMenuYieldTransition,
} from './motion';
export type SiteHeaderNavItem = {
  href: string;
  label: string;
  current?: boolean;
  external?: boolean;
};

export function ShellNavLink({
  href,
  external,
  className,
  children,
  ...rest
}: {
  href: string;
  external?: boolean;
  className: string;
  children: ReactNode;
} & Pick<ComponentProps<'a'>, 'tabIndex' | 'onClick' | 'aria-current'>) {
  if (external) {
    return (
      <a href={href} className={className} {...rest}>
        {children}
      </a>
    );
  }

  return (
    <a href={href} className={className} {...rest}>
      {children}
    </a>
  );
}

export type MobileNavLabels = {
  siteMenu: string;
  primaryNav: string;
  languageLabel: string;
  languageChange: string;
  themeLabel: string;
  themeLight: string;
  themeDark: string;
  themeAuto: string;
};

/**
 * Mobile-menu actions. A React node closes the menu when a button or link is
 * activated. A function receives `closeMenu` and decides. `null` shows none.
 */
export type SiteHeaderMobileActions =
  | ReactNode
  | ((controls: { closeMenu: () => void }) => ReactNode);

function findMenuActionControl(target: EventTarget | null) {
  if (!(target instanceof Element)) return null;
  const control = target.closest('button, a[href], [role="button"], [role="link"]');
  if (!control) return null;
  if (control.matches(':disabled, [aria-disabled="true"], [data-disabled], [data-pending]')) {
    return null;
  }
  // Popup triggers keep the menu mounted. React Aria dialogs expose `aria-expanded`
  // and do not always set `aria-haspopup`.
  if (control.hasAttribute('aria-haspopup') || control.hasAttribute('aria-expanded')) return null;
  return control;
}

function getActivationKeyKind(event: KeyboardEvent, control: Element): 'enter' | 'space' | null {
  if (event.key === 'Enter') return 'enter';
  const isLink =
    control.getAttribute('role') === 'link' ||
    (!control.hasAttribute('role') && control.tagName === 'A' && control.hasAttribute('href'));
  if (isLink) return null;
  if (event.key === ' ' || event.key === 'Spacebar' || event.code === 'Space') return 'space';
  return null;
}

function matchesActivationKey(event: KeyboardEvent, kind: 'enter' | 'space') {
  if (kind === 'enter') return event.key === 'Enter';
  return event.key === ' ' || event.key === 'Spacebar' || event.code === 'Space';
}

/**
 * True from `sm` up, where the bar renders the header actions. `SiteHeader`
 * provides it, so the bar and the menu read one breakpoint value.
 */
export const ActionsInBarContext = createContext<boolean | null>(null);

/**
 * Passes the bar/menu split down to the menu. Context, not a prop: `AnimatePresence`
 * keeps the exiting menu's last props, so a prop would stay stale during the exit.
 * Context still reaches the exiting subtree, so its copy unmounts in the same
 * commit the bar's copy mounts.
 */
export const ActionsInBarProvider = ActionsInBarContext.Provider;

/** Closes the menu when a button or link inside is activated, except popup triggers. */
export function ClosingMenuActions({
  onClose,
  enabled = true,
  className = 'flex w-full flex-col gap-2.5',
  children,
}: {
  onClose: () => void;
  enabled?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const actionsRef = useRef<HTMLDivElement>(null);
  const enabledRef = useRef(enabled);
  const onCloseRef = useRef(onClose);
  const mountedRef = useRef(false);
  const closeScheduledRef = useRef(false);
  const pendingKeyPressRef = useRef<{ control: Element; kind: 'enter' | 'space' } | null>(null);

  useLayoutEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useLayoutEffect(() => {
    enabledRef.current = enabled;
    onCloseRef.current = onClose;
  }, [enabled, onClose]);

  const scheduleClose = useCallback(() => {
    if (closeScheduledRef.current) return;
    closeScheduledRef.current = true;
    // Defer closing to a microtask so the control's own onPress / onClick runs
    // first (ButtonContext merges before element props, and a native DOM click
    // listener fires before React's root-delegated click handler).
    queueMicrotask(() => {
      closeScheduledRef.current = false;
      if (!mountedRef.current || !enabledRef.current) return;
      onCloseRef.current();
    });
  }, []);

  useEffect(() => {
    const root = actionsRef.current;
    if (!root) return;

    const clearPendingKeyPress = () => {
      pendingKeyPressRef.current = null;
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (!enabledRef.current) return;
      if (event.target instanceof Node && !root.contains(event.target)) return;
      const control = findMenuActionControl(event.target);
      const kind = control ? getActivationKeyKind(event, control) : null;
      if (control && kind && control.hasAttribute('data-react-aria-pressable')) {
        if (!event.repeat) {
          pendingKeyPressRef.current = { control, kind };
        }
        return;
      }
      pendingKeyPressRef.current = null;
    };

    const onClick = (event: MouseEvent) => {
      if (!enabledRef.current) return;
      if (event.target instanceof Node && !root.contains(event.target)) return;
      const control = findMenuActionControl(event.target);
      if (!control) return;
      // React Aria pressables activate on `keyup` (e.g. Enter on macOS, submit
      // buttons, and links dispatch a native click on keydown before onPress).
      // Closing on that premature click would steal focus before keyup and
      // cancel the consumer's onPress; defer to keyup / onPress instead while
      // still allowing pointer, virtual, and slot={null} clicks to close.
      if (pendingKeyPressRef.current?.control === control) return;
      scheduleClose();
    };

    // React Aria registers its `keyup` activation handler on `document` in the
    // capture phase. Listening in the bubble phase runs after `onPress` even
    // for controls that opt out of `ButtonContext` / `LinkContext` (`slot={null}`).
    const onKeyUp = (event: KeyboardEvent) => {
      const pending = pendingKeyPressRef.current;
      if (!pending || !matchesActivationKey(event, pending.kind)) return;
      pendingKeyPressRef.current = null;
      if (!enabledRef.current) return;
      if (!(event.target instanceof Node) || !pending.control.contains(event.target)) return;
      if (!root.contains(pending.control) || !findMenuActionControl(pending.control)) return;
      scheduleClose();
    };

    root.addEventListener('keydown', onKeyDown, true);
    root.addEventListener('click', onClick);
    document.addEventListener('keyup', onKeyUp);
    document.addEventListener('pointerdown', clearPendingKeyPress, true);
    window.addEventListener('blur', clearPendingKeyPress);
    return () => {
      root.removeEventListener('keydown', onKeyDown, true);
      root.removeEventListener('click', onClick);
      document.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('pointerdown', clearPendingKeyPress, true);
      window.removeEventListener('blur', clearPendingKeyPress);
    };
  }, [scheduleClose]);

  const pressContext = useMemo(
    () => ({
      onPress: (event: PressEvent) => {
        if (!enabledRef.current) return;
        const root = actionsRef.current;
        if (!root || !root.contains(event.target)) return;
        if (findMenuActionControl(event.target)) scheduleClose();
      },
    }),
    [scheduleClose],
  );

  return (
    <div ref={actionsRef} className={className}>
      <ButtonContext.Provider value={pressContext}>
        <LinkContext.Provider value={pressContext}>{children}</LinkContext.Provider>
      </ButtonContext.Provider>
    </div>
  );
}

/** Renders menu actions in the bottom card below `sm`, and nothing from `sm` up. */
function MobileMenuActions({
  actions,
  mobileActions,
  hasBarActions,
  barActionSlotRef,
  hasLeadingActions,
  leadingActionSlotRef,
  navCount,
  onClose,
  prefersReducedMotion,
}: {
  actions?: ReactNode;
  mobileActions?: SiteHeaderMobileActions;
  /** Persistent bar controls portaled into the bottom card below `sm`. */
  hasBarActions: boolean;
  barActionSlotRef?: (node: HTMLDivElement | null) => void;
  /** Extra mobile-menu controls portaled into the bottom card below `sm`. */
  hasLeadingActions: boolean;
  leadingActionSlotRef?: (node: HTMLDivElement | null) => void;
  navCount: number;
  onClose: () => void;
  prefersReducedMotion: boolean | null;
}) {
  const actionsInBar = useContext(ActionsInBarContext);
  const resolvedActions = actionsInBar
    ? null
    : mobileActions !== undefined
      ? typeof mobileActions === 'function'
        ? mobileActions({ closeMenu: onClose })
        : mobileActions
      : actions;
  const showBarSlot = !actionsInBar && hasBarActions;
  const showLeadingSlot = !actionsInBar && hasLeadingActions;
  const autoCloseActions = typeof mobileActions !== 'function';

  if (!resolvedActions && !showBarSlot && !showLeadingSlot) return null;

  return (
    <motion.div
      data-mobile-menu-actions=""
      className="shrink-0 px-4"
      initial={prefersReducedMotion ? false : { opacity: 0, transform: 'translateY(-8px)' }}
      animate={{ opacity: 1, transform: 'translateY(0px)' }}
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : {
              ...navItemEntranceTransition,
              delay: DURATION.navStagger * navCount,
            }
      }
    >
      <div className="flex flex-col gap-2.5 rounded-[40px] bg-neutral-alpha-200 p-4">
        {resolvedActions ? (
          autoCloseActions ? (
            <ClosingMenuActions onClose={onClose}>{resolvedActions}</ClosingMenuActions>
          ) : (
            <div className="flex flex-col gap-2.5">{resolvedActions}</div>
          )
        ) : null}
        {showBarSlot ? <div ref={barActionSlotRef} className="contents" /> : null}
        {showLeadingSlot ? <div ref={leadingActionSlotRef} className="contents" /> : null}
      </div>
    </motion.div>
  );
}

export function MobileNavPanel({
  navItems,
  open,
  headerHeight,
  selectedTheme,
  languages,
  language,
  onLanguageChange,
  prefersReducedMotion,
  onClose,
  onExitComplete,
  onThemeChange,
  labels,
  renderLink,
  actions,
  mobileActions,
  hasBarActions,
  barActionSlotRef,
  hasLeadingActions,
  leadingActionSlotRef,
  yieldToSheet,
  searchAction,
}: {
  navItems: SiteHeaderNavItem[];
  open: boolean;
  headerHeight: number;
  selectedTheme: SiteHeaderThemeOption;
  languages: SiteHeaderLanguageOption[];
  language: string;
  onLanguageChange: (id: string) => void;
  prefersReducedMotion: boolean | null;
  onClose: () => void;
  onExitComplete: () => void;
  onThemeChange: (option: SiteHeaderThemeOption) => void;
  labels: MobileNavLabels;
  /** Bar actions. Used in the menu when `mobileActions` is omitted. */
  actions?: ReactNode;
  /** Menu actions below `sm`. Overrides `actions` when set, including `null`. */
  mobileActions?: SiteHeaderMobileActions;
  /** Persistent bar controls portaled into the bottom card below `sm`. */
  hasBarActions: boolean;
  barActionSlotRef?: (node: HTMLDivElement | null) => void;
  /** Extra mobile-menu controls portaled into the bottom card below `sm`. */
  hasLeadingActions: boolean;
  leadingActionSlotRef?: (node: HTMLDivElement | null) => void;
  /** Play the sheet-matched close while the menu is still mounted. */
  yieldToSheet?: boolean;
  searchAction?: ReactNode;
  renderLink?: (
    item: SiteHeaderNavItem,
    className: string,
    children: ReactNode,
    options?: { onClick?: () => void },
  ) => ReactNode;
}) {
  const closedPose = prefersReducedMotion
    ? { opacity: 0 }
    : { opacity: 0, transform: 'translateY(-20px) scale(0.98)' };
  const openPose = prefersReducedMotion
    ? { opacity: 1 }
    : { opacity: 1, transform: 'translateY(0px) scale(1)' };

  return (
    <AnimatePresence onExitComplete={onExitComplete}>
      {open ? (
        <motion.div
          key="mobile-nav"
          id="mobile-nav-menu"
          role={yieldToSheet ? undefined : 'dialog'}
          aria-modal={yieldToSheet ? undefined : true}
          aria-hidden={yieldToSheet || undefined}
          aria-label={labels.siteMenu}
          className={`bg-surface-raised fixed inset-0 z-50 flex h-dvh w-full origin-top flex-col gap-4 rounded-b-[32px] outline-none min-[1121px]:hidden ${yieldToSheet ? 'pointer-events-none' : ''}`}
          initial={
            prefersReducedMotion
              ? { opacity: 0 }
              : { opacity: 0, transform: 'translateY(-12px) scale(0.98)' }
          }
          animate={yieldToSheet ? closedPose : openPose}
          exit={
            prefersReducedMotion
              ? { opacity: 0, transition: { duration: 0 } }
              : {
                  opacity: 0,
                  transform: 'translateY(-20px) scale(0.98)',
                  transition: yieldToSheet ? { duration: 0 } : mobileMenuCloseTransition,
                }
          }
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : yieldToSheet
                ? sheetMenuYieldTransition
                : mobileMenuOpenTransition
          }
        >
          <div className="shrink-0" style={{ height: headerHeight }} aria-hidden />

          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain pb-5">
            <div className="shrink-0 px-6">
              {searchAction ? <div className="pt-3 pb-4">{searchAction}</div> : null}
              {searchAction ? <Divider appearance="muted" className="shrink-0" /> : null}
              <nav className="flex flex-col py-4" aria-label={labels.primaryNav}>
                {navItems.map((item, index) => {
                  const { href, label, external, current } = item;
                  const className = current
                    ? 'type-body-lg-medium text-text-base-emphasis bg-primary-alpha-200 focus-visible:ring-border-focus flex w-full items-center rounded-4xl px-5 py-3 outline-none focus-visible:ring-2'
                    : 'type-body-lg-medium text-text-base hover:bg-neutral-alpha-200 focus-visible:ring-border-focus flex w-full items-center rounded-4xl px-5 py-3 outline-none focus-visible:ring-2';
                  return (
                    <motion.div
                      key={href}
                      className="w-full"
                      initial={
                        prefersReducedMotion ? false : { opacity: 0, transform: 'translateY(-8px)' }
                      }
                      animate={{ opacity: 1, transform: 'translateY(0px)' }}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { ...navItemEntranceTransition, delay: DURATION.navStagger * index }
                      }
                    >
                      {renderLink ? (
                        renderLink(item, className, label, { onClick: onClose })
                      ) : (
                        <ShellNavLink
                          href={href}
                          external={external}
                          onClick={onClose}
                          className={className}
                          aria-current={current ? 'page' : undefined}
                        >
                          {label}
                        </ShellNavLink>
                      )}
                    </motion.div>
                  );
                })}
              </nav>
            </div>

            <div className="mt-auto flex shrink-0 flex-col gap-4">
              <MobileMenuActions
                actions={actions}
                mobileActions={mobileActions}
                hasBarActions={hasBarActions}
                barActionSlotRef={barActionSlotRef}
                hasLeadingActions={hasLeadingActions}
                leadingActionSlotRef={leadingActionSlotRef}
                navCount={navItems.length}
                onClose={onClose}
                prefersReducedMotion={prefersReducedMotion}
              />

              <motion.div
                className="flex shrink-0 items-center justify-between px-6"
                initial={
                  prefersReducedMotion ? false : { opacity: 0, transform: 'translateY(-8px)' }
                }
                animate={{ opacity: 1, transform: 'translateY(0px)' }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : {
                        ...navItemEntranceTransition,
                        delay: DURATION.navStagger * navItems.length,
                      }
                }
              >
                <ThemeSegmentedControl
                  iconOnly
                  selectedTheme={selectedTheme}
                  onThemeChange={onThemeChange}
                  labels={labels}
                />

                <HeaderLanguageMenu
                  variant="pill"
                  languages={languages}
                  language={language}
                  onLanguageChange={onLanguageChange}
                  labels={labels}
                />
              </motion.div>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
