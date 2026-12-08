'use client';

import { useState, useSyncExternalStore, type ReactElement } from 'react';
import { BellSimpleIcon } from '@phosphor-icons/react';
import { Badge } from '@veli-design/react/badge';
import { Button } from '@veli-design/react/button';
import { Sheet } from '@veli-design/react/sheet';
import { Popover, PopoverDialog, PopoverTrigger } from '@veli-design/react/popover';
import {
  NotificationTrayContent,
  notificationTrayLabels,
  type NotificationTrayContentProps,
} from './notification-tray-content';

export { NotificationTrayContent, notificationTrayLabels } from './notification-tray-content';
export type {
  NotificationItem,
  NotificationFilter,
  NotificationTrayContentProps,
} from './notification-tray-content';

export type NotificationTrayProps = Omit<NotificationTrayContentProps, 'onClose'> & {
  isOpen?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  /** Show the bell, title and unread count in a full-width trigger. */
  triggerVariant?: 'icon' | 'row';
  /** A Veli/React Aria Button with an accessible name. */
  trigger?: ReactElement;
};

// Mirrors Veli's lg breakpoint. MediaQueryList requires a concrete length.
const mobileQuery = '(max-width: 1024px)';
function subscribeToViewport(callback: () => void) {
  const query = window.matchMedia(mobileQuery);
  query.addEventListener('change', callback);
  return () => query.removeEventListener('change', callback);
}
const isMobileViewport = () => window.matchMedia(mobileQuery).matches;
const serverViewport = () => false;

export function NotificationTray({
  isOpen,
  defaultOpen = false,
  onOpenChange,
  trigger,
  triggerVariant = 'icon',
  ...contentProps
}: NotificationTrayProps) {
  const [localOpen, setLocalOpen] = useState(defaultOpen);
  const open = isOpen ?? localOpen;
  const mobile = useSyncExternalStore(subscribeToViewport, isMobileViewport, serverViewport);
  const labels = { ...notificationTrayLabels, ...contentProps.labels };
  const { unreadCount } = contentProps;
  const triggerLabel =
    unreadCount > 0 ? `${labels.title}, ${unreadCount} ${labels.unread}` : labels.title;
  const unreadBadge =
    unreadCount > 0 ? (
      <Badge size="sm" intent="danger" appearance="emphasis" count={unreadCount} dir="ltr" />
    ) : null;
  const isEmpty = contentProps.items.length === 0 && !contentProps.isLoading && !contentProps.error;

  function changeOpen(next: boolean) {
    if (isOpen === undefined) setLocalOpen(next);
    onOpenChange?.(next);
  }

  return (
    <PopoverTrigger isOpen={open} onOpenChange={changeOpen}>
      {trigger ??
        (triggerVariant === 'row' ? (
          <Button
            aria-label={triggerLabel}
            intent="secondary"
            appearance="ghost"
            size="md"
            className="h-auto w-full justify-start rounded-full bg-neutral-alpha-200 px-4 py-3.5 text-text-base-emphasis data-[hovered]:bg-neutral-alpha-300 data-[pressed]:scale-100 data-[pressed]:bg-neutral-alpha-300 [&>span]:w-full [&>span]:px-0 [&>span]:gap-2 [&>span>svg]:mx-0"
          >
            <span className="flex w-full items-center gap-2">
              <BellSimpleIcon className="size-5 shrink-0" weight="bold" aria-hidden />
              <span className="type-body-lg-medium min-w-0 flex-1 text-start">{labels.title}</span>
              {unreadBadge ? (
                <span aria-hidden className="shrink-0">
                  {unreadBadge}
                </span>
              ) : null}
            </span>
          </Button>
        ) : (
          <Button
            aria-label={triggerLabel}
            intent="secondary"
            appearance="transparent"
            size="md"
            iconOnly
            className="relative overflow-visible"
          >
            <span className="relative inline-flex size-4 shrink-0">
              <BellSimpleIcon className="size-4" weight="bold" aria-hidden />
              {unreadBadge ? (
                <span
                  aria-hidden
                  className="absolute -top-1.5 start-full ms-1 flex w-max -translate-x-1/2 -translate-y-1/2 rtl:translate-x-1/2"
                >
                  {unreadBadge}
                </span>
              ) : null}
            </span>
          </Button>
        ))}
      {mobile ? (
        <Sheet
          isOpen={open}
          onOpenChange={changeOpen}
          size="full"
          overlayClassName="z-[70]"
          className="veli-notification-sheet h-[85svh] max-h-[85svh] max-w-none rounded-t-3xl bg-surface-raised [&>.veli-sheet-content]:h-full [&>.veli-sheet-content]:pb-0"
        >
          {/* Visual grabber only; shared Sheet handles native scrolling and dismissal. */}
          <div
            aria-hidden
            data-notification-drag-handle
            className="flex shrink-0 justify-center py-3"
          >
            <span className="h-1 w-10 rounded-full bg-border-base-emphasis" />
          </div>
          <NotificationTrayContent
            {...contentProps}
            className={`${contentProps.items.length === 0 ? '[&>.veli-notification-scroll]:pb-[max(env(safe-area-inset-bottom),calc(var(--spacing)*4))]' : '[&>.veli-notification-scroll]:pb-[env(safe-area-inset-bottom)]'} ${contentProps.className ?? ''}`}
            onClose={() => changeOpen(false)}
          />
        </Sheet>
      ) : (
        <Popover
          placement="bottom end"
          offset={12}
          showArrow={false}
          className={`z-40 w-[389px] shrink-0 motion-reduce:transition-none [&>div]:max-h-[inherit] [&>div]:rounded-4xl [&>div]:shadow-sm [&>div>div]:max-h-[inherit] motion-reduce:[&>div]:transition-none ${isEmpty ? 'h-[603px] [&>div]:h-full [&_.veli-notification-header]:h-10 [&_.veli-notification-header]:min-h-0 [&_.veli-notification-header>h2]:ps-2' : ''}`}
        >
          <PopoverDialog aria-label={labels.title} className="max-h-[inherit]">
            <NotificationTrayContent {...contentProps} />
          </PopoverDialog>
        </Popover>
      )}
    </PopoverTrigger>
  );
}
