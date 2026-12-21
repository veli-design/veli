import type { Meta, StoryObj } from '@storybook/react';
import { DocsPreviewFrame, GhostAppBar, GhostPage, docsPreviewParameters } from './docs-preview';
import { useState } from 'react';
import { addons } from 'storybook/internal/preview-api';
import {
  SiteFooter,
  SiteFooterLanguageToggle,
  SiteFooterThemeToggle,
  type SiteFooterColorScheme,
  type SiteFooterProps,
} from '@tradenetcorp/veli-blocks/site-footer';
import { useVeliLanguage } from '@veli-design/react/provider';
import { providerSwitcherUpdatedEvent } from '../../.storybook/custom-addons/provider/shared';

function useContent() {
  const dv = useVeliLanguage().language === 'dv';
  return {
    startLabel: dv ? 'ޚިދުމަތުގެ މަޢުލޫމާތު' : 'Service information',
    endLabel: dv ? 'ސިޔާސަތުތައް' : 'Policies',
    startLinks: [
      { id: 'about', label: dv ? 'ތަޢާރަފު' : 'About', href: '#about' },
      { id: 'roadmap', label: dv ? 'މަގުޗާޓު' : 'Roadmap', href: '#roadmap' },
    ],
    endLinks: [
      { id: 'privacy', label: dv ? 'ޕްރައިވަސީ ސިޔާސަތު' : 'Privacy policy', href: '#privacy' },
      { id: 'terms', label: dv ? 'ބޭނުންކުރުމުގެ ޝަރުޠުތައް' : 'Terms of use', href: '#terms' },
    ],
    themeLabels: {
      change: dv ? 'ތީމު ބަދަލުކުރަން' : 'Change theme',
      label: dv ? 'ތީމު' : 'Theme',
      light: dv ? 'އަލި' : 'Light',
      dark: dv ? 'އަނދިރި' : 'Dark',
      auto: dv ? 'އޮޓޯ' : 'Auto',
    },
  };
}

// Localized defaults fill in only the props a story or control leaves unset.
function LocalizedFooter(args: Partial<SiteFooterProps>) {
  const { startLabel, endLabel, startLinks, endLinks } = useContent();
  return (
    <SiteFooter
      startLabel={startLabel}
      endLabel={endLabel}
      {...args}
      startLinks={args.startLinks ?? startLinks}
      endLinks={args.endLinks ?? endLinks}
    />
  );
}

function LongLabelsFooter(args: Partial<SiteFooterProps>) {
  const { startLinks } = useContent();
  return (
    <LocalizedFooter
      startLinks={[{ ...startLinks[0], label: startLinks[0].label.repeat(5) }]}
      {...args}
    />
  );
}

function ThemeToggleSlot() {
  const [colorScheme, setColorScheme] = useState<SiteFooterColorScheme>('system');
  const { themeLabels } = useContent();
  return (
    <SiteFooterThemeToggle
      colorScheme={colorScheme}
      onColorSchemeChange={setColorScheme}
      labels={themeLabels}
    />
  );
}

function LanguageToggleSlot() {
  const dv = useVeliLanguage().language === 'dv';
  return (
    <SiteFooterLanguageToggle
      targetLanguage={
        dv ? { id: 'en', label: 'English' } : { id: 'dv', label: 'ދިވެހި', dir: 'rtl' }
      }
      onLanguageChange={(id) => {
        addons.getChannel().emit(providerSwitcherUpdatedEvent, {
          language: id === 'dv' ? 'dv' : 'en',
        });
      }}
    />
  );
}

const meta = {
  title: 'Blocks/Site footer',
  component: SiteFooter,
  parameters: { layout: 'fullscreen' },
  render: (args) => <LocalizedFooter {...args} />,
} satisfies Meta<typeof SiteFooter>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const LongLabels: Story = { render: (args) => <LongLabelsFooter {...args} /> };
export const EmptyGroups: Story = { args: { startLinks: [], endLinks: [] } };
export const WithEndSlot: Story = {
  args: { endSlot: <span className="type-caption-regular">Version 2.4.0</span> },
};
export const WithThemeToggle: Story = { args: { endSlot: <ThemeToggleSlot /> } };
export const WithLanguageToggle: Story = { args: { endSlot: <LanguageToggleSlot /> } };

export const DocsPreview: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: docsPreviewParameters,
  render: (args) => (
    <DocsPreviewFrame>
      <GhostAppBar />
      <GhostPage className="min-h-0 flex-1 overflow-hidden px-5 pt-6 sm:px-10" />
      <LocalizedFooter endSlot={<LanguageToggleSlot />} {...args} />
    </DocsPreviewFrame>
  ),
};
