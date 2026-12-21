import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, within } from '@storybook/test';
import { useEffect, useState } from 'react';
import { SignInPage } from '@tradenetcorp/veli-blocks/sign-in';
import { SignInDialog } from '@tradenetcorp/veli-blocks/sign-in/dialog';
import { docsPreviewParameters } from './docs-preview';
import { Button } from '@veli-design/react/button';
import { VeliProvider } from '@veli-design/react/provider';

const meta = {
  title: 'Blocks/Sign In',
  id: 'blocks-sign-in',
  parameters: { layout: 'fullscreen' },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function AlternateAccountAction() {
  const [status, setStatus] = useState<'idle' | 'pending' | 'complete'>('idle');

  useEffect(() => {
    if (status !== 'pending') return;
    const timeout = window.setTimeout(() => setStatus('complete'), 1200);
    return () => window.clearTimeout(timeout);
  }, [status]);

  return (
    <>
      <Button
        className="w-full"
        intent="secondary"
        appearance="fill"
        size="lg"
        isPending={status === 'pending'}
        onPress={() => setStatus('pending')}
      >
        Continue to Example account
      </Button>
      <div role="status" className="type-caption-regular text-text-base-subtle not-empty:mt-2">
        {status === 'complete' ? 'Demo sign-in complete.' : null}
      </div>
    </>
  );
}

function Example({
  overlay = false,
  alternate = false,
  rtl = false,
  decorate = false,
  footerKind = 'text',
}: {
  overlay?: boolean;
  alternate?: boolean;
  rtl?: boolean;
  decorate?: boolean;
  footerKind?: 'text' | 'link' | 'none';
}) {
  const [isOpen, setOpen] = useState(false);
  const background = decorate ? (
    <div
      data-test-decoration=""
      className="absolute inset-0 bg-gradient-to-br from-transparent to-neutral-alpha-200"
    />
  ) : undefined;
  const content = {
    background,
    identity: (
      <span className="type-title-2-semibold">
        {alternate ? 'Example account' : 'Example services'}
      </span>
    ),
    title: rtl ? 'ސައިން އިން' : alternate ? 'Access your account' : 'Sign in',
    description: rtl
      ? 'ތިޔަ އެކައުންޓްގެ ތަފުސީލު ބައްލަވާ.'
      : alternate
        ? 'Sign in to manage your account details.'
        : 'Sign in to find and manage your applications.',
    action: alternate ? (
      <AlternateAccountAction />
    ) : (
      <Button className="w-full" intent="secondary" appearance="fill" size="lg">
        {rtl ? 'ކުރިއަށް' : 'Continue with your account'}
      </Button>
    ),
    footer:
      rtl || footerKind === 'none' ? undefined : footerKind === 'link' ? (
        <>
          Need help?{' '}
          <a href="#example-help" className="underline">
            Read the sign-in guide.
          </a>
        </>
      ) : (
        'Demo only. No authentication service is connected.'
      ),
  };
  return overlay ? (
    <main className="p-6">
      <Button onPress={() => setOpen(true)}>{content.title}</Button>
      <SignInDialog
        {...content}
        closeLabel={rtl ? 'ލައްޕާ' : 'Close sign-in'}
        isOpen={isOpen}
        onOpenChange={setOpen}
      />
    </main>
  ) : (
    <main
      id={footerKind === 'link' ? 'example-help' : undefined}
      lang={rtl ? 'dv' : 'en'}
      dir={rtl ? 'rtl' : 'ltr'}
    >
      <SignInPage
        {...content}
        back={
          <Button intent="secondary" appearance="ghost">
            {rtl ? 'ފަހަތަށް' : 'Back'}
          </Button>
        }
      />
    </main>
  );
}

export const OnSurface: Story = { render: () => <Example /> };
export const ResponsiveOverlay: Story = { render: () => <Example overlay /> };
export const LinkedHelp: Story = { render: () => <Example footerKind="link" /> };
export const NoFooter: Story = { render: () => <Example footerKind="none" /> };
export const AlternateIdentity: Story = {
  render: () => <Example alternate />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const action = canvas.getByRole('button', { name: 'Continue to Example account' });
    await userEvent.click(action);
    await expect(action).toHaveAttribute('aria-busy', 'true');
    await expect(action).toHaveAttribute('aria-disabled', 'true');
    await expect(await canvas.findByText('Demo sign-in complete.')).toBeVisible();
    await expect(action).not.toHaveAttribute('aria-busy');
  },
};
export const RtlOnSurface: Story = {
  render: () => (
    <VeliProvider language="dv">
      <Example rtl />
    </VeliProvider>
  ),
};
export const RtlResponsiveOverlay: Story = {
  render: () => (
    <VeliProvider language="dv">
      <Example rtl overlay />
    </VeliProvider>
  ),
};

export const OptionalBackground: Story = { render: () => <Example overlay decorate /> };

export const DocsPreview: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: docsPreviewParameters,
  render: () => <Example />,
};
