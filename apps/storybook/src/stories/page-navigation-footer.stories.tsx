import type { Meta, StoryObj } from '@storybook/react';
import { DocsPreviewFrame, GhostPage, docsPreviewParameters } from './docs-preview';
import { PageNavigationFooter } from '@tradenetcorp/veli-blocks/page-navigation-footer';
import { SiteShell } from '@tradenetcorp/veli-blocks/site-shell';
import { pageNavigationFooterContent } from '@tradenetcorp/veli-blocks/examples/page-navigation-footer-content';
import { useVeliLanguage } from '@veli-design/react/provider';
import { Link } from '@veli-design/react/link';
import { GoogleLogoIcon } from '@phosphor-icons/react';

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
        socialEndSlot={<GoogleFavoritesAction />}
        {...args}
        label={args.label ?? content.label}
      />
    );
  },
} satisfies Meta<typeof PageNavigationFooter>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const WithoutSocialEndSlot: Story = { args: { socialEndSlot: null } };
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

const renderMinistrySurface: NonNullable<Story['render']> = (args) => (
  <SiteShell header={null}>
    <div className="w-full flex-1 px-4 pt-12">
      <div className="mx-auto min-h-48 w-full" style={{ maxWidth: args.contentMaxWidth ?? 936 }}>
        <h1 className="type-heading-4-medium">Ministry home page</h1>
      </div>
    </div>
    {meta.render(args)}
  </SiteShell>
);

export const MinistrySurface: Story = {
  args: { contentMaxWidth: 1200 },
  render: renderMinistrySurface,
};

// Consumer-owned illustration; previews intentionally have no destination.
function GoogleFavoritesAction() {
  const { language } = useVeliLanguage();
  return (
    <Link
      size="sm"
      intent="secondary"
      render={(props) =>
        'href' in props ? (
          <a {...props}>{props.children}</a>
        ) : (
          // Without a destination React Aria renders a span. Keep its preview cursor link-like.
          <span {...props} className={`${props.className} cursor-pointer`} />
        )
      }
    >
      <GoogleLogoIcon size={16} weight="bold" aria-hidden="true" />
      <span>{language === 'dv' ? 'ފޭވަރިޓްސްއަށް އިތުރުކުރޭ' : 'Add to favorites'}</span>
    </Link>
  );
}

export const WithSocialEndSlot: Story = {
  args: { contentMaxWidth: 1200 },
  render: (args, context) =>
    renderMinistrySurface({ ...args, socialEndSlot: <GoogleFavoritesAction /> }, context),
};

export const SocialEndSlotOnly: Story = {
  render: (args) => (
    <PageNavigationFooter
      {...args}
      label={args.label ?? 'Page navigation'}
      socialEndSlot={<GoogleFavoritesAction />}
    />
  ),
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
