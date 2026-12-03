import type { Meta, StoryObj } from '@storybook/react';
import { DocsPreviewFrame, GhostPage, docsPreviewParameters } from './docs-preview';
import { PageNavigationFooter } from '@tradenetcorp/veli-blocks/page-navigation-footer';
import { pageNavigationFooterContent } from '@tradenetcorp/veli-blocks/examples/page-navigation-footer-content';
import { useVeliLanguage } from '@veli-design/react/provider';

const meta = {
  title: 'Blocks/Page navigation footer',
  component: PageNavigationFooter,
  parameters: {
    layout: 'fullscreen',
    // Avoid serializing React 19 development owners inside social icon props.
    docs: { source: { type: 'code' } },
  },
  // Keep localized defaults in render so only explicit controls override them.
  args: { label: undefined },
  render: (args) => {
    const { language } = useVeliLanguage();
    const content = pageNavigationFooterContent(language);
    return (
      <PageNavigationFooter
        {...content}
        identity={{
          ...content.identity,
          logo: (
            <img
              src="/blocks/example-organization-emblem.svg"
              alt=""
              width={61}
              height={70}
              className="object-contain"
            />
          ),
        }}
        {...args}
        label={args.label ?? content.label}
      />
    );
  },
} satisfies Meta<typeof PageNavigationFooter>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const NoLogo: Story = {
  render: (args) => {
    const { language } = useVeliLanguage();
    const content = pageNavigationFooterContent(language);
    return <PageNavigationFooter {...content} {...args} label={args.label ?? content.label} />;
  },
};
export const Minimal: Story = {
  render: (args) => (
    <PageNavigationFooter
      identity={{ name: 'Example service' }}
      {...args}
      label={args.label ?? 'Organization information'}
    />
  ),
};
export const Empty: Story = {
  render: (args) => <PageNavigationFooter {...args} label={args.label ?? 'Page navigation'} />,
};
export const LongLabels: Story = {
  render: (args) => {
    const { language } = useVeliLanguage();
    const content = pageNavigationFooterContent(language);
    return (
      <PageNavigationFooter
        {...content}
        identity={{ ...content.identity, name: content.identity.name.repeat(4) }}
        internalLinks={content.internalLinks.map((link) => ({
          ...link,
          label: link.label.repeat(5),
        }))}
        externalLinks={content.externalLinks.map((link) => ({
          ...link,
          label: link.label.repeat(5),
        }))}
        {...args}
        label={args.label ?? content.label}
      />
    );
  },
};

export const DocsPreview: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: docsPreviewParameters,
  render: (args) => (
    <DocsPreviewFrame>
      <GhostPage className="min-h-0 flex-1 px-5 pt-12 sm:px-10" cards={0} />
      {meta.render(args)}
    </DocsPreviewFrame>
  ),
};
