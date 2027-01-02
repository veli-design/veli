import type { Meta, StoryObj } from '@storybook/react';
import { DocsPreviewFrame, GhostPage, docsPreviewParameters } from './docs-preview';
import { useState, type ReactNode } from 'react';
import {
  BuildingsIcon,
  ClockCounterClockwiseIcon,
  GearIcon,
  HandshakeIcon,
  LockIcon,
  ShieldCheckIcon,
  SquaresFourIcon,
  TrayIcon,
  UserGearIcon,
  UsersIcon,
} from '@phosphor-icons/react';
import type { Selection } from 'react-aria-components';
import { Avatar, type AvatarAppearance } from '@veli-design/react/avatar';
import { Menu, MenuItem, MenuPopover, MenuTrigger } from '@veli-design/react/menu';
import { VeliProvider, useVeliColorScheme, useVeliLanguage } from '@veli-design/react/provider';
import {
  SideNav,
  SideNavBackButton,
  SideNavCollapsedOrgButton,
  SideNavHeader,
  SideNavHeaderRow,
  SideNavLevelSwap,
  SideNavMenu,
  SideNavMenuBadge,
  SideNavMenuButton,
  SideNavMenuItem,
  SideNavMenuLabel,
  SideNavOrgAvatar,
  SideNavOrgCaret,
  SideNavOrgName,
  SideNavOrgSecondary,
  SideNavOrgSwitcher,
  SideNavSectionLabel,
  SideNavTitle,
  SideNavTrigger,
  useSideNav,
} from '@tradenetcorp/veli-blocks/side-nav';

type Organization = {
  id: string;
  name: string;
  nameDv: string;
  secondaryText: string;
  secondaryTextDv: string;
  avatar: { initials: string; appearance: AvatarAppearance };
};

type LocalizedOrganization = Omit<Organization, 'nameDv' | 'secondaryTextDv'>;

const organizations: Organization[] = [
  {
    id: 'island-holidays',
    name: 'Island Holidays',
    nameDv: 'އައިލެންޑް ހޮލިޑޭސް',
    secondaryText: 'Owner · Travel agency',
    secondaryTextDv: 'އޯނަރ · ޓްރެވެލް އެޖެންސީ',
    avatar: { initials: 'IH', appearance: 'teal' },
  },
  {
    id: 'coral-tours',
    name: 'Coral Tours',
    nameDv: 'ކޮރަލް ޓުއަރސް',
    secondaryText: 'Admin · Tour operator',
    secondaryTextDv: 'އެޑްމިން · ޓުއަރ އޮޕެރޭޓަރ',
    avatar: { initials: 'CT', appearance: 'blue' },
  },
  {
    id: 'reef-logistics',
    name: 'Reef Logistics',
    nameDv: 'ރީފް ލޮޖިސްޓިކްސް',
    secondaryText: 'Member · Logistics',
    secondaryTextDv: 'މެމްބަރު · ލޮޖިސްޓިކްސް',
    avatar: { initials: 'RL', appearance: 'emerald' },
  },
];

type NavItem = {
  id: string;
  label: string;
  icon: ReactNode;
  href?: string;
  badge?: string;
};

function SideNavStory({
  defaultCollapsed = false,
  startNested = false,
  docsPreview = false,
}: {
  defaultCollapsed?: boolean;
  startNested?: boolean;
  docsPreview?: boolean;
}) {
  const { language } = useVeliLanguage();
  const isDv = language === 'dv';
  const [level, setLevel] = useState<'organization' | 'access'>(
    startNested ? 'access' : 'organization',
  );
  const [levelDirection, setLevelDirection] = useState(1);
  const [selectedItemId, setSelectedItemId] = useState(startNested ? 'restricted' : 'people');
  const [organizationId, setOrganizationId] = useState(organizations[0]!.id);

  const localizedOrganizations = organizations.map((entry) => ({
    id: entry.id,
    name: isDv ? entry.nameDv : entry.name,
    secondaryText: isDv ? entry.secondaryTextDv : entry.secondaryText,
    avatar: entry.avatar,
  }));
  const organization =
    localizedOrganizations.find((entry) => entry.id === organizationId) ??
    localizedOrganizations[0]!;

  const labels = {
    section: isDv ? 'އޮގަނައިޒޭޝަން' : 'Organisation',
    collapse: isDv ? 'ސައިޑްބާރ ބަންދުކުރައްވާ' : 'Collapse sidebar',
    expand: isDv ? 'ސައިޑްބާރ ހުޅުއްވާ' : 'Expand sidebar',
    organizationSwitcher: isDv ? 'އޮގަނައިޒޭޝަން ބަދަލުކުރައްވާ' : 'Switch organization',
  };

  const organizationItems: NavItem[] = [
    {
      id: 'overview',
      label: isDv ? 'އޯވަވިއު' : 'Overview',
      icon: <SquaresFourIcon weight="bold" />,
      href: '#overview',
    },
    {
      id: 'people',
      label: isDv ? 'މީހުން' : 'People',
      icon: <UsersIcon weight="bold" />,
      href: '#people',
      badge: '1',
    },
    {
      id: 'access',
      label: isDv ? 'އެކްސެސް' : 'Access',
      icon: <ShieldCheckIcon weight="bold" />,
      // Drill-in only — omit `href` so the row is a button, not a navigation link.
    },
    {
      id: 'representation',
      label: isDv ? 'ރެޕްރެޒެންޓޭޝަން' : 'Representation',
      icon: <HandshakeIcon weight="bold" />,
      href: '#representation',
      badge: '1',
    },
    {
      id: 'activity',
      label: isDv ? 'އެކްޓިވިޓީ' : 'Activity',
      icon: <ClockCounterClockwiseIcon weight="bold" />,
      href: '#activity',
    },
    {
      id: 'settings',
      label: isDv ? 'ސެޓިންގްސް' : 'Settings',
      icon: <GearIcon weight="bold" />,
      href: '#settings',
    },
  ];

  const accessItems: NavItem[] = [
    {
      id: 'roles',
      label: isDv ? 'ރޯލްސް' : 'Roles',
      icon: <UserGearIcon weight="bold" />,
      href: '#roles',
    },
    {
      id: 'services',
      label: isDv ? 'ޚިދުމަތްތައް' : 'Services',
      icon: <BuildingsIcon weight="bold" />,
      href: '#services',
    },
    {
      id: 'apps',
      label: isDv ? 'އެޕްތައް' : 'Apps',
      icon: <SquaresFourIcon weight="bold" />,
      href: '#apps',
    },
    {
      id: 'locker',
      label: isDv ? 'ލޮކަރ، ވޮލެޓް، އިންބޮކްސް' : 'Locker, Wallet, Inbox',
      icon: <TrayIcon weight="bold" />,
      href: '#locker',
    },
    {
      id: 'restricted',
      label: isDv ? 'މަނާކޮށްފައިވާ ޚިދުމަތްތައް' : 'Restricted services',
      icon: <LockIcon weight="bold" />,
      href: '#restricted',
    },
  ];

  const items = level === 'access' ? accessItems : organizationItems;
  const accessTitle = isDv ? 'އެކްސެސް' : 'Access';
  const ariaLabel = level === 'access' ? accessTitle : labels.section;

  function goToAccess() {
    setLevelDirection(1);
    setLevel('access');
    setSelectedItemId('restricted');
  }

  function goToOrganization(selectedId = 'access') {
    setLevelDirection(-1);
    setLevel('organization');
    setSelectedItemId(selectedId);
  }

  function handleItemPress(id: string) {
    if (level === 'organization' && id === 'access') {
      goToAccess();
      return;
    }
    setSelectedItemId(id);
  }

  function handleOrganizationSelection(keys: Selection) {
    if (keys === 'all') return;
    const id = [...keys][0];
    if (typeof id === 'string') {
      setOrganizationId(id);
      goToOrganization('people');
    }
  }

  const nav = (
    <SideNav aria-label={ariaLabel} defaultCollapsed={defaultCollapsed}>
      <StoryLevels
        level={level}
        levelDirection={levelDirection}
        labels={labels}
        organization={organization}
        organizations={localizedOrganizations}
        items={items}
        selectedItemId={selectedItemId}
        accessTitle={accessTitle}
        onItemPress={handleItemPress}
        onOrganizationSelection={handleOrganizationSelection}
        onBack={() => goToOrganization('access')}
      />
    </SideNav>
  );

  if (docsPreview) {
    return (
      <DocsPreviewFrame className="flex-row items-start justify-center gap-10 p-6 sm:justify-start">
        {nav}
        <GhostPage className="min-w-0 flex-1 pe-4 pt-10 max-sm:hidden" />
      </DocsPreviewFrame>
    );
  }

  return (
    <div className="bg-surface-base flex min-h-[480px] items-start justify-center p-8">{nav}</div>
  );
}

function OrganizationAvatar({
  organization,
  size,
}: {
  organization: LocalizedOrganization;
  size: '28' | '36' | '44';
}) {
  const { language } = useVeliLanguage();
  const { colorScheme } = useVeliColorScheme();
  const avatar =
    size === '28' ? (
      <Avatar
        size={size}
        {...organization.avatar}
        type="initials"
        alt={organization.name}
        lang={language}
      />
    ) : (
      <SideNavOrgAvatar size={size} {...organization.avatar} alt={organization.name} />
    );

  // Use English for the initials, but keep the menu avatar's alt text in the story language.
  return language === 'dv' ? (
    <VeliProvider language="en" colorScheme={colorScheme}>
      {avatar}
    </VeliProvider>
  ) : (
    avatar
  );
}

function OrganizationMenu({
  organization,
  organizations,
  labels,
  onSelectionChange,
  children,
}: {
  organization: LocalizedOrganization;
  organizations: LocalizedOrganization[];
  labels: { organizationSwitcher: string };
  onSelectionChange: (keys: Selection) => void;
  children: ReactNode;
}) {
  return (
    <MenuTrigger>
      {children}
      <MenuPopover placement="bottom start" className="min-w-[var(--trigger-width)]">
        <Menu
          aria-label={labels.organizationSwitcher}
          selectionMode="single"
          selectedKeys={new Set([organization.id])}
          onSelectionChange={onSelectionChange}
          disallowEmptySelection
          className="[&_[data-veli-menu-selection-slot]]:order-last"
        >
          {organizations.map((entry) => (
            <MenuItem
              key={entry.id}
              id={entry.id}
              aria-label={`${entry.name} ${entry.secondaryText}`}
              textValue={entry.name}
              description={entry.secondaryText}
              startIcon={<OrganizationAvatar organization={entry} size="28" />}
            >
              {entry.name}
            </MenuItem>
          ))}
        </Menu>
      </MenuPopover>
    </MenuTrigger>
  );
}

function StoryLevels({
  level,
  levelDirection,
  labels,
  organization,
  organizations,
  items,
  selectedItemId,
  accessTitle,
  onItemPress,
  onOrganizationSelection,
  onBack,
}: {
  level: 'organization' | 'access';
  levelDirection: number;
  labels: {
    section: string;
    collapse: string;
    expand: string;
    organizationSwitcher: string;
  };
  organization: LocalizedOrganization;
  organizations: LocalizedOrganization[];
  items: NavItem[];
  selectedItemId: string;
  accessTitle: string;
  onItemPress: (id: string) => void;
  onOrganizationSelection: (keys: Selection) => void;
  onBack: () => void;
}) {
  const { collapsed } = useSideNav();
  const { direction: writingDirection } = useVeliLanguage();

  const menu = (
    <SideNavMenu>
      {items.map((item) => (
        <SideNavMenuItem key={item.id}>
          <SideNavMenuButton
            href={item.href}
            isActive={item.id === selectedItemId}
            onPress={() => onItemPress(item.id)}
          >
            {item.icon}
            <SideNavMenuLabel>{item.label}</SideNavMenuLabel>
            {item.badge ? <SideNavMenuBadge>{item.badge}</SideNavMenuBadge> : null}
          </SideNavMenuButton>
        </SideNavMenuItem>
      ))}
    </SideNavMenu>
  );

  // Keep one trigger mounted across collapse so keyboard focus is not discarded.
  return (
    <div className={`relative flex w-full flex-col ${collapsed ? 'items-center' : ''}`}>
      <div className={collapsed ? 'shrink-0' : 'absolute end-0 top-0 z-10'}>
        <SideNavTrigger collapseLabel={labels.collapse} expandLabel={labels.expand} />
      </div>
      {collapsed ? (
        <>
          <OrganizationMenu
            organization={organization}
            organizations={organizations}
            labels={labels}
            onSelectionChange={onOrganizationSelection}
          >
            <SideNavCollapsedOrgButton aria-label={labels.organizationSwitcher}>
              <OrganizationAvatar organization={organization} size="36" />
            </SideNavCollapsedOrgButton>
          </OrganizationMenu>
          <div aria-hidden="true" className="h-1 w-2.5 shrink-0" />
          {menu}
        </>
      ) : (
        <SideNavLevelSwap
          level={level}
          direction={levelDirection}
          writingDirection={writingDirection}
        >
          {level === 'access' ? (
            <SideNavHeader>
              <SideNavHeaderRow>
                <SideNavBackButton onPress={onBack}>{organization.name}</SideNavBackButton>
                <span aria-hidden="true" className="inline-block size-9 shrink-0" />
              </SideNavHeaderRow>
              <SideNavTitle>{accessTitle}</SideNavTitle>
            </SideNavHeader>
          ) : (
            <SideNavHeader>
              <SideNavHeaderRow inset>
                <SideNavSectionLabel>{labels.section}</SideNavSectionLabel>
                <span aria-hidden="true" className="inline-block size-9 shrink-0" />
              </SideNavHeaderRow>
              <OrganizationMenu
                organization={organization}
                organizations={organizations}
                labels={labels}
                onSelectionChange={onOrganizationSelection}
              >
                <SideNavOrgSwitcher aria-label={labels.organizationSwitcher}>
                  <OrganizationAvatar organization={organization} size="44" />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5 overflow-hidden">
                    <SideNavOrgName>{organization.name}</SideNavOrgName>
                    <SideNavOrgSecondary>{organization.secondaryText}</SideNavOrgSecondary>
                  </span>
                  <SideNavOrgCaret />
                </SideNavOrgSwitcher>
              </OrganizationMenu>
              <div aria-hidden="true" className="h-2 w-full shrink-0" />
            </SideNavHeader>
          )}
          {menu}
        </SideNavLevelSwap>
      )}
    </div>
  );
}

const meta = {
  title: 'Blocks/Side nav',
  component: SideNavStory,
  argTypes: { docsPreview: { table: { disable: true } } },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof SideNavStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Nested: Story = {
  args: { startNested: true },
};

export const Collapsed: Story = {
  args: { defaultCollapsed: true },
};

export const DocsPreview: Story = {
  tags: ['!dev', '!autodocs'],
  args: { docsPreview: true },
  parameters: docsPreviewParameters,
};
