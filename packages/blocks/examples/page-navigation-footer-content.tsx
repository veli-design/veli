import { FacebookLogoIcon, XLogoIcon, EnvelopeSimpleIcon, LinkIcon } from '@phosphor-icons/react';

/** Sample application data, deliberately outside the downloadable block. */
export function pageNavigationFooterContent(language: 'en' | 'dv') {
  const dv = language === 'dv';
  return {
    label: dv ? 'ސަފުހާގެ ލިންކުތައް' : 'Page navigation',
    identity: {
      name: dv
        ? 'މާލީކަންކަމާއި ސަރުކާރު ކުންފުނިތަކާ ބެހޭ ވުޒާރާ'
        : 'Ministry of Finance and Public Enterprises',
      description: dv
        ? 'މާލީކަންކަމާއި ސަރުކާރު ކުންފުނިތަކާ ބެހޭ ވުޒާރާ\nއަމީނީ މަގު، ބްލޮކް 379، މާލެ،\nދިވެހިރާއްޖެ'
        : 'Ministry of Finance and Public Enterprises\nAmeenee Magu, Block 379, Male’,\nRepublic of Maldives',
    },
    internalLinks: [
      { id: 'about', label: dv ? 'ތައާރަފު' : 'About', href: '/about' },
      { id: 'media', label: dv ? 'މީޑިއާ' : 'Media', href: '/about#media' },
      { id: 'services', label: dv ? 'ޚިދުމަތްތައް' : 'Services', href: '/about#services' },
      { id: 'contact', label: dv ? 'ގުޅަން' : 'Contact', href: '/about#contact' },
    ],
    externalLinks: [
      {
        id: 'tenders',
        label: dv ? 'ނޭޝަނަލް ޓެންޑަރ ބޯޑު' : 'National Tender Board',
        href: 'https://www.finance.gov.mv/',
      },
      {
        id: 'procurement',
        label: dv ? 'ޕްރޮކިއުމަންޓް ޕޯޓަލް' : 'Procurement Portal',
        href: 'https://www.finance.gov.mv/',
      },
      {
        id: 'pay',
        label: dv ? 'ނޭޝަނަލް ޕޭ ކޮމިޝަން' : 'National Pay Commission',
        href: 'https://www.finance.gov.mv/',
      },
      {
        id: 'finance',
        label: dv ? 'ދައުލަތުގެ މާލިއްޔަތު' : 'Public Finance',
        href: 'https://www.finance.gov.mv/',
      },
      {
        id: 'budget',
        label: dv ? 'ގައުމީ ބަޖެޓް' : 'National Budget',
        href: 'https://www.finance.gov.mv/',
      },
      {
        id: 'public-procurement',
        label: dv ? 'ދައުލަތުގެ ޕްރޮކިއުމެންޓް' : 'Public Procurement',
        href: 'https://www.finance.gov.mv/',
      },
    ],
    socialLabel: dv ? 'ގުޅަން' : 'Social and contact links',
    socialLinks: [
      {
        id: 'facebook',
        label: 'Facebook',
        href: 'https://www.facebook.com/',
        icon: <FacebookLogoIcon weight="bold" size={16} />,
      },
      { id: 'x', label: 'X', href: 'https://x.com/', icon: <XLogoIcon weight="bold" size={16} /> },
      {
        id: 'email',
        label: dv ? 'އީމެއިލް' : 'Email',
        href: 'mailto:hello@example.test',
        icon: <EnvelopeSimpleIcon weight="bold" size={16} />,
      },
      {
        id: 'website',
        label: dv ? 'ވެބްސައިޓް' : 'Website',
        href: 'https://www.finance.gov.mv/',
        icon: <LinkIcon weight="bold" size={16} />,
      },
    ],
  };
}
