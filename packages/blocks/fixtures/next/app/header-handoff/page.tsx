'use client';

import { useEffect, useState } from 'react';
import { BellSimpleIcon, CaretRightIcon, QuestionIcon } from '@phosphor-icons/react';
import { Avatar } from '@veli-design/react/avatar';
import { Badge } from '@veli-design/react/badge';
import { Button } from '@veli-design/react/button';
import { Popover, PopoverDialog, PopoverTrigger } from '@veli-design/react/popover';
import { VeliProvider } from '@veli-design/react/provider';
import { Sheet } from '@veli-design/react/sheet';
import { ApplicationHeader } from '../../header-adapter';
import {
  AccountPanel,
  type AccountPanelAccount,
} from '../../components/blocks/account-panel/account-panel';
import {
  NotificationTray,
  type NotificationFilter,
  type NotificationItem,
} from '../../components/blocks/notification-tray/notification-tray';
import {
  ACTIONS_IN_BAR_QUERY,
  useMinWidthMatch,
} from '../../components/blocks/site-header/site-header';

const FLAG_SRC =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="12"><rect width="18" height="12" fill="#D21034"/><rect x="3" y="3" width="8" height="6" fill="#007E3A"/><circle cx="8" cy="6" r="2" fill="#fff"/></svg>',
  );

const accounts: AccountPanelAccount[] = [
  {
    id: 'primary',
    displayName: 'Aisha Ahmed',
    secondaryText: 'aisha@example.test',
    secondaryTextLang: 'en',
    secondaryTextDir: 'ltr',
    badge: 'Primary User',
  },
  {
    id: 'other',
    displayName: 'Ali Hassan',
    secondaryText: 'ali@example.test',
    secondaryTextLang: 'en',
    secondaryTextDir: 'ltr',
  },
];

const notifications: NotificationItem[] = [
  {
    id: 'progress',
    content: (
      <>
        Your application is now <strong>in progress</strong>.
      </>
    ),
    timestamp: '5 minutes ago',
    time: '09:30',
    unread: true,
    intent: 'warning',
    href: '/about',
  },
  {
    id: 'complete',
    content: (
      <>
        Your application is <strong>complete</strong>. View the outcome.
      </>
    ),
    timestamp: '1 month ago',
    time: '10:15',
    intent: 'success',
    href: '/about',
  },
];

function StatefulAccountControl() {
  const actionsInBar = useMinWidthMatch(ACTIONS_IN_BAR_QUERY);
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(accounts[0].id);
  const selected = accounts.find((account) => account.id === selectedId) ?? accounts[0];
  const others = accounts.filter((account) => account.id !== selected.id);

  return (
    <AccountPanel
      selectedAccount={selected}
      accountGroups={[{ id: 'other', accounts: others }]}
      labels={{
        trigger: 'Account',
        dialog: 'Your account',
        close: 'Close',
        otherAccounts: 'Other accounts',
        loading: 'Loading accounts…',
        pending: 'Working…',
      }}
      isOpen={open}
      onOpenChange={setOpen}
      onAccountSelect={(id) => {
        setSelectedId(id);
        setOpen(false);
      }}
      signOut={{ label: 'Sign out', onPress: () => setOpen(false) }}
      trigger={
        actionsInBar ? undefined : (
          <Button
            intent="secondary"
            appearance="transparent"
            size="md"
            aria-label="Account"
            className="h-auto w-full justify-start rounded-full bg-surface-raised p-2 pe-4"
          >
            <Avatar
              size="44"
              appearance="neutral"
              initials={selected.displayName}
              type="initials"
            />
            <span className="min-w-0 flex-1 text-start">{selected.displayName}</span>
            <CaretRightIcon aria-hidden size={16} />
          </Button>
        )
      }
    />
  );
}

function StatefulNotificationControl() {
  const actionsInBar = useMinWidthMatch(ACTIONS_IN_BAR_QUERY);
  const [filter, setFilter] = useState<NotificationFilter>('all');
  const unreadCount = notifications.filter((item) => item.unread).length;
  const visibleItems = notifications.filter((item) => filter === 'all' || item.unread);

  return (
    <NotificationTray
      items={visibleItems}
      unreadCount={unreadCount}
      filter={filter}
      onFilterChange={setFilter}
      trigger={
        actionsInBar ? undefined : (
          <Button
            intent="secondary"
            appearance="transparent"
            size="md"
            aria-label="Notifications"
            className="h-auto w-full justify-start rounded-full bg-surface-raised p-3 pe-4"
          >
            <BellSimpleIcon aria-hidden size={16} weight="bold" />
            <span className="min-w-0 flex-1 text-start">Notifications</span>
            <Badge size="sm" intent="danger" appearance="emphasis" count={unreadCount} dir="ltr" />
          </Button>
        )
      }
    />
  );
}

export default function HeaderHandoffPage() {
  const [quickActionCount, setQuickActionCount] = useState(0);
  const [leadingActionCount, setLeadingActionCount] = useState(0);
  const [detachedActionCount, setDetachedActionCount] = useState(0);
  const [popoverActionCount, setPopoverActionCount] = useState(0);
  const [externalSheetOpen, setExternalSheetOpen] = useState(false);

  useEffect(() => {
    const onToggleExternal = (event: Event) => {
      const detail = (event as CustomEvent<boolean>).detail;
      setExternalSheetOpen(Boolean(detail));
    };
    window.addEventListener('fixture:external-sheet', onToggleExternal);
    return () => window.removeEventListener('fixture:external-sheet', onToggleExternal);
  }, []);

  return (
    <VeliProvider language="en" colorScheme="light">
      <div lang="en" dir="ltr" className="bg-surface-raised text-text-base min-h-screen">
        <ApplicationHeader
          language="en"
          colorScheme="light"
          flagSrc={FLAG_SRC}
          search={{ label: 'Search gov.mv', onSubmit: () => {} }}
          barActions={
            <>
              <StatefulNotificationControl />
              <StatefulAccountControl />
              <Button
                intent="secondary"
                appearance="transparent"
                size="sm"
                onPress={() => setQuickActionCount((count) => count + 1)}
              >
                Quick action
              </Button>
              <PopoverTrigger>
                <Button
                  intent="secondary"
                  appearance="transparent"
                  size="sm"
                  aria-label="Help popover"
                  aria-haspopup="dialog"
                >
                  <QuestionIcon aria-hidden size={16} />
                  Help popover
                </Button>
                <Popover placement="bottom end" showArrow={false} offset={8}>
                  <PopoverDialog aria-label="Help dialog" className="p-4">
                    <Button
                      intent="secondary"
                      appearance="transparent"
                      size="sm"
                      onPress={() => setPopoverActionCount((count) => count + 1)}
                    >
                      Popover inner button
                    </Button>
                  </PopoverDialog>
                </Popover>
              </PopoverTrigger>
            </>
          }
          mobileMenuLeading={
            <>
              <Button
                intent="secondary"
                appearance="transparent"
                size="sm"
                className="w-full"
                onPress={() => setLeadingActionCount((count) => count + 1)}
              >
                Leading action
              </Button>
              <Button
                slot={null}
                intent="secondary"
                appearance="transparent"
                size="sm"
                className="w-full"
                onPress={() => setDetachedActionCount((count) => count + 1)}
              >
                Context-free action
              </Button>
              <a
                href="#leading-target"
                className="type-body-sm-medium inline-flex w-full items-center justify-center rounded-full px-3 py-2"
              >
                Leading link
              </a>
              <Button
                intent="secondary"
                appearance="transparent"
                size="sm"
                className="w-full"
                aria-haspopup="menu"
              >
                Leading popup
              </Button>
            </>
          }
        />

        <main id="main-content" tabIndex={-1} className="space-y-4 p-4 focus:outline-none">
          <h1>Header handoff fixture</h1>
          <p data-testid="quick-action-count">{quickActionCount}</p>
          <p data-testid="leading-action-count">{leadingActionCount}</p>
          <p data-testid="detached-action-count">{detachedActionCount}</p>
          <p data-testid="popover-action-count">{popoverActionCount}</p>
          <div id="leading-target" tabIndex={-1}>
            Leading target
          </div>
          <Button
            intent="secondary"
            appearance="transparent"
            size="sm"
            onPress={() => setExternalSheetOpen(true)}
          >
            Open external sheet
          </Button>
          <Sheet
            isOpen={externalSheetOpen}
            onOpenChange={setExternalSheetOpen}
            position="bottom"
            size="full"
            overlayClassName="z-[80]"
          >
            <Sheet.Handle />
            <Sheet.Header>
              <Sheet.Title>External sheet</Sheet.Title>
              <Sheet.Close aria-label="Close external sheet" />
            </Sheet.Header>
            <Sheet.Body>
              <p>Unrelated document sheet outside SiteHeader.</p>
            </Sheet.Body>
          </Sheet>
          <div className="h-[120vh]" aria-hidden />
        </main>
      </div>
    </VeliProvider>
  );
}
