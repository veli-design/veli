// Curated for service teams, not a second package changelog. Keep newest month first.
export const news = {
  title: 'What’s new',
  description:
    "Release notes for Veli, the Maldives Government Design System. See what's changed, what's new, and what it means for your service.",
  href: '/docs/whats-new/',
  overview: 'A shared foundation for government services',
  introduction:
    'Veli brings design guidance, accessible components and reusable page sections together for teams building public services in Dhivehi and English.',
};
export const layers = [
  {
    title: 'Foundations',
    text: 'Colour, type, spacing and motion: the shared language behind every service.',
    slug: 'foundations',
    href: '/docs/foundations/',
  },
  {
    title: 'Components',
    text: 'Accessible, bilingual building blocks, from buttons to date pickers.',
    slug: 'components',
    href: '/docs/components/',
  },
  {
    title: 'Patterns',
    text: 'Tested ways to ask questions, check answers and handle errors.',
    slug: 'patterns',
    href: '/docs/patterns/',
  },
  {
    title: 'Blocks',
    text: 'Ready-made page sections to assemble a service faster.',
    slug: 'blocks',
    href: '/docs/blocks/',
  },
  {
    title: 'Bilingual by default',
    text: 'Dhivehi and English, with right-to-left support.',
    slug: 'language',
    href: '/docs/foundations/language-direction/',
  },
];
export const releases = [
  {
    month: 'November 2026',
    date: '2026-11',
    title: 'Smoother navigation and one-time codes',
    intro:
      'A more usable page picker, cleaner verification fields and a responsive app directory for government services.',
    illustration: 'pagination/pagination-intro-1',
    width: '2400',
    height: '1384',
    caption: 'Pagination keeps long result sets navigable.',
    changes: [
      {
        name: 'Keep long page lists within reach',
        text: 'The Pagination ellipsis menu fits the available space and scrolls without covering its trigger.',
      },
      {
        name: 'Keep one-time codes legible',
        text: 'OTPInput hides password-manager icons but still supports SMS one-time-code autofill.',
      },
      {
        name: 'Find apps and sites on smaller screens',
        text: 'The Site Header app switcher adjusts its column count, supports longer names and explains when a search returns no matches.',
      },
    ],
    links: [
      {
        label: 'React 0.20.2 release notes',
        href: 'https://github.com/veli-design/veli/releases/tag/%40veli-design%2Freact%400.20.2',
      },
      {
        label: 'Site Header 0.14.1 changes',
        href: 'https://github.com/veli-design/veli/blob/5f494caa/packages/blocks/src/site-header/CHANGELOG.md',
      },
    ],
  },
  {
    month: 'October 2026',
    date: '2026-10',
    title: 'Clearer actions and keyboard focus',
    intro:
      'Secondary actions can stand out on high-contrast backgrounds, while retaining an obvious focus indicator for keyboard users.',
    illustration: 'button/button-focus-1',
    width: '2400',
    height: '424',
    caption: 'Visible focus helps keyboard users locate the current action.',
    changes: [
      {
        name: 'High-contrast buttons',
        text: 'Secondary Button appearances support highContrast with state colours for light and dark themes.',
      },
      {
        name: 'Larger radio controls',
        text: 'Radio supports an extra-large size with a larger label and helper text.',
      },
    ],
    links: [
      {
        label: 'UI 0.17.0 release notes',
        href: 'https://github.com/veli-design/veli/releases/tag/%40tradenetcorp%2Fveli-ui%400.17.0',
      },
    ],
  },
  {
    month: 'September 2026',
    date: '2026-09',
    title: 'More ways to browse and enter dates',
    intro:
      'Choose between paging through results and loading more in place, and let people type a date without opening the calendar.',
    changes: [
      {
        name: 'Load more results',
        text: 'Pagination offers item counts, progress and a loading indicator for services with progressively loaded lists.',
      },
      {
        name: 'Type a date directly',
        text: 'DatePicker now includes editable date segments, a calendar trigger and form submission.',
      },
    ],
    links: [
      {
        label: 'UI 0.13.0 release notes',
        href: 'https://github.com/veli-design/veli/releases/tag/%40tradenetcorp%2Fveli-ui%400.13.0',
      },
    ],
  },
];

export function newsMarkdown() {
  return (
    [
      '# ' + news.title,
      news.description,
      '## Overview',
      news.overview,
      news.introduction,
      ...layers.map((layer) => '- [' + layer.title + '](' + layer.href + '): ' + layer.text),
      '## Earlier releases',
      ...releases.flatMap((release) => [
        '### ' + release.month + ': ' + release.title,
        release.intro,
        ...release.changes.map((item) => '- **' + item.name + ':** ' + item.text),
        ...release.links.map((link) => '[' + link.label + '](' + link.href + ')'),
      ]),
    ].join('\n\n') + '\n'
  );
}
