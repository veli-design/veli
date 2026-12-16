'use client';

import { useCallback, useState, type ReactNode } from 'react';
import NextLink from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Button } from '@veli-design/react/button';
import {
  SiteHeader,
  type SiteHeaderColorScheme,
  type SiteHeaderLabels,
  type SiteHeaderOverlayState,
  type SiteHeaderSwitcherItem,
} from '../components/blocks/site-header/site-header';
import { SiteFooter, SiteFooterLanguageToggle } from '../components/blocks/site-footer/site-footer';
import { SiteShell } from '../components/blocks/site-shell/site-shell';
import {
  PreviewBanner,
  type PreviewBannerNotice,
} from '../components/blocks/preview-banner/preview-banner';

const labelsEn: SiteHeaderLabels = {
  openAppSwitcher: 'Open app switcher',
  closeAppSwitcher: 'Close app switcher',
  browse: 'Browse government apps and sites',
  introPrefix: 'Jump into any app or site to go deeper, or use search to find one.',
  introEmphasis: 'Select Gov.mv to return home.',
  appsBlurb: 'Shared government services under one address.',
  sitesBlurb: 'Ministries and agencies at gov.mv.',
  apps: 'Apps',
  sites: 'Sites',
  youAreHere: 'You are here',
  scrollToViewMore: 'Scroll to view more',
  searchAppsAndSites: 'Search apps and sites',
  search: 'Start typing...',
  filter: 'Filter',
  showAll: 'Show all',
  appsOnly: 'Apps only',
  sitesOnly: 'Sites only',
  showingApps: (count) => ({
    lead: 'Showing all Apps: ',
    countLabel: count === 1 ? '1 result' : `${count} results`,
  }),
  showingSites: (count) => ({
    lead: 'Showing all Sites: ',
    countLabel: count === 1 ? '1 result' : `${count} results`,
  }),
  searchSummary: (query, appCount, siteCount) => {
    const total = appCount + siteCount;
    return {
      countLabel: total === 1 ? '1 result' : `${total} results`,
      rest: ` for “${query}”`,
    };
  },
  noAppsMatch: (query) => `No apps match “${query}”`,
  noSitesMatch: (query) => `No sites match “${query}”`,
  noAppsOrSitesMatch: (query) => `No apps or sites match “${query}”`,
  searchEmptyHint: 'Check the spelling, or clear the search to see all GOVMV apps and sites.',
  label: 'An Official website of the Maldives Government',
  howToIdentify: 'How to identify',
  officialLinksTitle: 'Official website links end with .gov.mv',
  officialLinksDescription: 'Government agencies communicate via .gov.mv websites.',
  secureWebsitesTitle: 'Secure websites use HTTPS',
  secureWebsitesDescription: 'Look for a lock or https:// as an added precaution.',
  languageLabel: 'Language',
  languageChange: 'Change language',
  themeLabel: 'Theme',
  themeLight: 'Light',
  themeDark: 'Dark',
  themeAuto: 'Auto',
  menuOpen: 'Open menu',
  menuClose: 'Close menu',
  siteMenu: 'Site menu',
  primaryNav: 'Primary',
  skipToMain: 'Skip to main content',
};

const labelsDv: SiteHeaderLabels = {
  skipToMain: 'މައި ކޮންޓެންޓަށް ދިއުމަށް',
  openAppSwitcher: 'އެޕު މެނޫ ހުޅުވާ',
  closeAppSwitcher: 'އެޕު މެނޫ ބަންދުކުރޭ',
  browse: 'ސަރުކާރުގެ ޚިދުމަތްތަކާއި ސައިޓްތައް ބަލަން',
  introPrefix: 'އިތުރު ތަފުސީލު ބަލަން އެޕަކަށް ވަދޭ.ނުވަތަ އެޕެއް ހޯދަން ސާޗުކުރޭ',
  introEmphasis: 'މައި ސަފުހާއަށް ދާން  Gov.mv އަށް ފިތާލާ',
  appsBlurb: 'ސަރުކާރުގެ ޚިދުމަތްތައް އެއް ފުރާޅެއްގެ ދަށުން.',
  sitesBlurb: 'gov.mv ގައިވާ ސަރުކާރުގެ ވުޒާރާތަކާއި އިދާރާތައް.',
  apps: 'އެޕުތައް',
  sites: 'ސައިޓުތައް',
  youAreHere: 'މިހާރު މި އެޕްގައި',
  scrollToViewMore: 'އިތުރަށް ބެލުމަށް ސްކްރޯލް ކުރައްވާ',
  searchAppsAndSites: 'އެޕުތަކާއި ސައިޓްތައް ހޯދަން',
  search: 'ހޯދަން',
  filter: 'ފިލްޓަރ',
  showAll: 'ހުރިހާ',
  appsOnly: 'އެޕުތައް އެކަނި',
  sitesOnly: 'ސައިޓުތައް އެކަނި',
  showingApps: (count) => ({ lead: 'ހުރިހާ އެޕެއް: ', countLabel: `${count} ނަތީޖާ` }),
  showingSites: (count) => ({ lead: 'ހުރިހާ ސައިޓެއް: ', countLabel: `${count} ނަތީޖާ` }),
  searchSummary: (query, appCount, siteCount) => {
    const parts: string[] = [];
    if (appCount > 0) parts.push(`${appCount} އެޕު`);
    if (siteCount > 0) parts.push(`${siteCount} ސައިޓު`);
    return {
      countLabel: `${appCount + siteCount} ނަތީޖާ`,
      rest: ` “${query}” އަށް: ${parts.join(' އަދި ')}`,
    };
  },
  noAppsMatch: (query) => `“${query}” އާ ގުޅޭ އެޕެއް ނުފެނުނު`,
  noSitesMatch: (query) => `“${query}” އާ ގުޅޭ ސައިޓެއް ނުފެނުނު`,
  noAppsOrSitesMatch: (query) => `“${query}” އާ ގުޅޭ އެޕެއް ނުވަތަ ސައިޓެއް ނުފެނުނު`,
  searchEmptyHint:
    'ސްޕެލިންގް ޗެކް ކުރައްވާ، ނުވަތަ ހުރިހާ GOVMV އެޕްތަކާއި ސައިޓްތައް ފެންނަން ސަރޗް ކްލިއަރ ކުރައްވާ۔',
  label: 'މިއީ ދިވެހި ސަރުކާރުގެ ރަސްމީ ވެބްސައިޓެއް',
  howToIdentify: 'ރަސްމީ ސައިޓެއްކަން ދެނެގަންނާނީ',
  officialLinksTitle: 'ރަސްމީ ވެބްސައިޓްތަކުގެ ލިންކު .gov.mv އިން ނިމޭނެ',
  officialLinksDescription:
    'ސަރުކާރުގެ އިދާރާތަކުން މުޢާމަލާތުކުރަނީ .gov.mv ވެބްސައިޓްތައް މެދުވެރިކޮށް',
  secureWebsitesTitle: 'ރައްކާތެރި ވެބްސައިޓްތަކުގައި HTTPS ބޭނުންކުރާނެ',
  secureWebsitesDescription:
    'ރައްކާތެރިކަމުގެ ފިޔަވަޅެއްގެ ގޮތުން، ތަޅެއްގެ ނިޝާން ނުވަތަ https:// ފެންނަން ހުރިތޯ ބަލާ',
  languageLabel: 'ބަސް',
  languageChange: 'ބަސް ބަދަލުކުރޭ',
  themeLabel: 'ތީމު',
  themeLight: 'އަލި',
  themeDark: 'އަނދިރި',
  themeAuto: 'އޮޓޯ',
  menuOpen: 'މެނޫ ހުޅުވާ',
  menuClose: 'މެނޫ ބަންދުކުރޭ',
  siteMenu: 'ސައިޓު މެނޫ',
  primaryNav: 'އަސާސީ',
};

const languages = [
  { id: 'en', label: 'English', dir: 'ltr' as const },
  { id: 'dv', label: 'ދިވެހި', dir: 'rtl' as const },
];

const appsEn: SiteHeaderSwitcherItem[] = [
  {
    id: 'govmv',
    name: 'Gov.mv',
    kind: 'app',
    href: '/shell',
    current: true,
    iconSrc: '/blocks/example-app-govmv.svg',
    description: 'The official entry point for public services.',
    searchNames: { en: 'Gov.mv', dv: 'Gov.mv' },
    infoParagraphs: [
      {
        leadIn: 'Gov.mv',
        body: 'is your single address for government public services, publications, and more. Open any app to go deeper into a specific service or entity, and select Gov.mv anytime to return home.',
      },
      {
        leadIn: 'Every service app has a widget',
        body: 'and your Gov.mv home brings them all together, a unified view of your government activity, with each widget acting as a shortcut into its app.',
      },
    ],
  },
  {
    id: 'applications',
    name: 'My Applications',
    kind: 'app',
    href: '/about',
    iconSrc: '/blocks/example-app-my-applications.svg',
    description: 'Track and continue government service applications.',
    searchNames: {
      en: ['My Applications', 'Applications'],
      dv: 'ހުށަހެޅުންތައް',
    },
  },
  {
    id: 'locker',
    name: 'Locker',
    kind: 'app',
    href: '/privacy',
    iconSrc: '/blocks/example-app-locker.svg',
    description: 'Secure storage for government documents.',
    searchNames: { en: 'Locker', dv: 'ލޮކަރ' },
  },
];

const appsDv: SiteHeaderSwitcherItem[] = [
  {
    id: 'govmv',
    name: 'Gov.mv',
    kind: 'app',
    href: '/shell',
    current: true,
    iconSrc: '/blocks/example-app-govmv.svg',
    description:
      'މިއީ އާންމު ޚިދުމަތްތަކަށް ވާސިލުވުމަށާއި ސަރުކާރުގެ ޝާއިއުކުރުންތައް ހޯދުމަށް ބޭނުންކުރާ މައިގަނޑު ދޮރާށެވެ.',
    searchNames: { en: 'Gov.mv', dv: 'Gov.mv' },
  },
  {
    id: 'applications',
    name: 'ހުށަހެޅުންތައް',
    kind: 'app',
    href: '/about',
    iconSrc: '/blocks/example-app-my-applications.svg',
    description:
      'ސަރުކާރުގެ ޚިދުމަތްތަކަށް ކުރެވިފައިވާ ހުށަހެޅުންތައް ބަލާލުމާއި ކުރިއަށް ގެންދިއުމަށް.',
    searchNames: {
      en: ['My Applications', 'Applications'],
      dv: 'ހުށަހެޅުންތައް',
    },
  },
  {
    id: 'locker',
    name: 'ލޮކަރ',
    kind: 'app',
    href: '/privacy',
    iconSrc: '/blocks/example-app-locker.svg',
    description:
      'ސަރުކާރުގެ ލިޔެކިޔުންތަކާއި ކްރެޑެންޝިއަލްތައް ރައްކާތެރިކަމާއެކު ރައްކާކުރުމަށް.',
    searchNames: { en: 'Locker', dv: 'ލޮކަރ' },
  },
];

const ministrySites: Array<{ id: string; en: string; dv: string }> = [
  {
    id: 'defence',
    en: 'Minister of Defence and National Service',
    dv: 'މިނިސްޓަރ އޮފް ޑިފެންސް އެންޑް ނޭޝަނަލް ސަރވިސް',
  },
  {
    id: 'foreign-affairs',
    en: 'Minister of Foreign Affairs',
    dv: 'މިނިސްޓަރ އޮފް ފޮރިން އެފެއާޒް',
  },
  {
    id: 'homeland',
    en: 'Minister of Homeland Security, Labour and Technology',
    dv: 'މިނިސްޓަރ އޮފް ހޯމްލޭންޑް ސެކިއުރިޓީ، ލޭބަރ އެންޑް ޓެކްނޯލޮޖީ',
  },
  {
    id: 'finance',
    en: 'Minister of Finance And Public Enterprises',
    dv: 'މިނިސްޓަރ އޮފް ފިނޭންސް އެންޑް ޕަބްލިކް އެންޓަރޕްރައިޒަސް',
  },
  {
    id: 'education',
    en: 'Minister of Education, Higher Education and Skills Development',
    dv: 'މިނިސްޓަރ އޮފް އެޑިޔުކޭޝަން، ހަޔަރ އެޑިޔުކޭޝަން އެންޑް ސްކިލްސް ޑިވެލޮޕްމަންޓް',
  },
  {
    id: 'health',
    en: 'Minister of Health, Family and Welfare',
    dv: 'މިނިސްޓަރ އޮފް ހެލްތު، ފެމިލީ އެންޑް ވެލްފެއަރ',
  },
  {
    id: 'economy',
    en: 'Minister of Economic Development, Transport and Trade',
    dv: 'މިނިސްޓަރ އޮފް އިކޮނޮމިކް ޑިވެލޮޕްމަންޓް، ޓްރާންސްޕޯޓް އެންޑް ޓްރޭޑް',
  },
  {
    id: 'fisheries',
    en: 'Minister of Fisheries, Agriculture and Ocean Resources',
    dv: 'މިނިސްޓަރ އޮފް ފިޝަރީޒް، އެގްރިކަލްޗަރ އެންޑް އޯޝަން ރިސޯސަސް',
  },
  {
    id: 'attorney-general',
    en: 'Attorney General',
    dv: 'ބަންޑާރަނައިބު',
  },
  {
    id: 'islamic-affairs',
    en: 'Minister of Islamic Affairs and Endowments',
    dv: 'މިނިސްޓަރ އޮފް އިސްލާމިކް އެފެއާޒް އެންޑް އެންޑައުމަންޓްސް',
  },
  {
    id: 'tourism',
    en: 'Minister of Tourism and Civil Aviation',
    dv: 'މިނިސްޓަރ އޮފް ޓޫރިޒަމް އެންޑް ސިވިލް އޭވިއޭޝަން',
  },
  {
    id: 'youth',
    en: 'Minister of Youth Empowerment, Sports and Fitness',
    dv: 'މިނިސްޓަރ އޮފް ޔޫތު އެމްޕަވަރމަންޓް، ސްޕޯޓްސް އެންޑް ފިޓްނަސް',
  },
  {
    id: 'arts',
    en: 'Minister of Arts, Culture and Heritage',
    dv: 'މިނިސްޓަރ އޮފް އާޓްސް، ކަލްޗަރ އެންޑް ހެރިޓޭޖް',
  },
  {
    id: 'infrastructure',
    en: 'Minister of Infrastructure, Housing and Urban Development',
    dv: 'މިނިސްޓަރ އޮފް އިންފްރާސްޓްރަކްޗަރ، ހައުސިންގ އެންޑް އަރބަން ޑިވެލޮޕްމަންޓް',
  },
  {
    id: 'climate',
    en: 'Minister of Climate Change, Environment and Energy',
    dv: 'މިނިސްޓަރ އޮފް ކްލައިމެޓް ޗޭންޖް، އެންވަޔަރަންމަންޓް އެންޑް އެނަރޖީ',
  },
];

const sitesEn: SiteHeaderSwitcherItem[] = ministrySites.map((site) => ({
  id: site.id,
  name: site.en,
  kind: 'site' as const,
  href: `https://${site.id}.gov.mv`,
  external: true,
  emblemSrc: '/blocks/example-organization-emblem.svg',
  description: `Official site for the ${site.en}.`,
  searchNames: { en: site.en, dv: site.dv },
}));

const sitesDv: SiteHeaderSwitcherItem[] = ministrySites.map((site) => ({
  id: site.id,
  name: site.dv,
  kind: 'site' as const,
  href: `https://${site.id}.gov.mv`,
  external: true,
  emblemSrc: '/blocks/example-organization-emblem.svg',
  description: 'ރަސްމީ ވެބްސައިޓް.',
  searchNames: { en: site.en, dv: site.dv },
}));

/**
 * Host adapter that composes site-header, site-footer, and site-shell.
 * Session, search, and draft-mode notice resolution stay in the application.
 */
export function ApplicationShell({
  children,
  notices = [],
  colorScheme = 'light',
  onColorSchemeChange,
  language = 'en',
  onLanguageChange,
  flagSrc,
  actions,
}: {
  children: ReactNode;
  notices?: PreviewBannerNotice[];
  colorScheme?: SiteHeaderColorScheme;
  onColorSchemeChange?: (scheme: SiteHeaderColorScheme) => void;
  language?: string;
  onLanguageChange?: (id: string) => void;
  flagSrc: string;
  actions?: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isDv = language === 'dv';
  const labels = isDv ? labelsDv : labelsEn;
  const apps = isDv ? appsDv : appsEn;
  const sites = isDv ? sitesDv : sitesEn;
  const targetLanguage = isDv ? languages[0] : languages[1];
  const [overlay, setOverlay] = useState<SiteHeaderOverlayState>({
    switcherOpen: false,
    switcherRendered: false,
    mobileMenuVisible: false,
  });

  const onOverlayChange = useCallback((next: SiteHeaderOverlayState) => {
    setOverlay(next);
  }, []);

  const navItems = [
    {
      href: '/shell',
      label: isDv ? 'ފުރަތަމަ ޞަފުޙާ' : 'Home',
      current: pathname === '/shell',
    },
    { href: '/media', label: isDv ? 'މީޑިއާ' : 'Media', current: pathname === '/media' },
    {
      href: '/services',
      label: isDv ? 'ޚިދުމަތްތައް' : 'Services',
      current: pathname === '/services',
    },
    {
      href: '/about',
      label: isDv ? 'އަޅުގަނޑުމެންނާ ބެހޭ' : 'About',
      current: pathname === '/about',
    },
    {
      href: '/contact',
      label: isDv ? 'ގުޅުއްވުމަށް' : 'Contact',
      current: pathname === '/contact',
    },
  ];

  return (
    <SiteShell
      overlay={overlay}
      notices={
        <PreviewBanner
          notices={notices}
          hidden={Boolean(overlay.switcherRendered || overlay.mobileMenuVisible)}
        />
      }
      header={
        <SiteHeader
          logo={
            <span className="type-body-md-semibold text-text-base-strong inline-flex h-[31px] items-center px-1">
              Gov.mv
            </span>
          }
          pathname={pathname}
          desktopNavItems={navItems}
          mobileNavItems={navItems}
          apps={apps}
          sites={sites}
          labels={labels}
          languages={languages}
          language={language}
          onLanguageChange={(id) => onLanguageChange?.(id)}
          colorScheme={colorScheme}
          onColorSchemeChange={(next) => onColorSchemeChange?.(next)}
          onNavigate={(href) => router.push(href)}
          onOverlayChange={onOverlayChange}
          flagSrc={flagSrc}
          actions={
            actions ?? (
              <Button intent="accent" appearance="fill" size="md">
                {isDv ? 'ސައިންއިން' : 'Sign In'}
              </Button>
            )
          }
          renderNavLink={(item, className, children, options) =>
            item.external ? (
              <a
                href={item.href}
                className={className}
                aria-current={item.current ? 'page' : undefined}
                onClick={options?.onClick}
              >
                {children}
              </a>
            ) : (
              <NextLink
                href={item.href}
                className={className}
                aria-current={item.current ? 'page' : undefined}
                onClick={options?.onClick}
              >
                {children}
              </NextLink>
            )
          }
        />
      }
      footer={
        <SiteFooter
          startLabel="Service information"
          endLabel="Policies"
          startLinks={[{ id: 'about', label: isDv ? 'ތަޢާރަފު' : 'About', href: '/about' }]}
          endLinks={[{ id: 'privacy', label: isDv ? 'ޕްރައިވަސީ' : 'Privacy', href: '/privacy' }]}
          endSlot={
            onLanguageChange && (
              <SiteFooterLanguageToggle
                targetLanguage={targetLanguage}
                onLanguageChange={onLanguageChange}
              />
            )
          }
          renderLink={(props) =>
            'href' in props ? <NextLink {...props} href={props.href!} /> : <span {...props} />
          }
        />
      }
    >
      {children}
    </SiteShell>
  );
}

export type { PreviewBannerNotice };
