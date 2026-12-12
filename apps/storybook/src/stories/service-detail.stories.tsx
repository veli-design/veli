import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { DocsPreviewFrame, docsPreviewParameters } from './docs-preview';
import { expect, userEvent, waitFor, within } from '@storybook/test';
import {
  ServiceDetail,
  ServiceDetailTable,
  type ServiceApply,
  type ServiceDetailProps,
} from '@tradenetcorp/veli-blocks/service-detail';
import {
  serviceDetailContent,
  serviceDetailSummaryOptions,
  serviceDetailFigmaContent,
  serviceDetailLongApplyingContent,
  serviceDetailVariableFeeContent,
} from '@tradenetcorp/veli-blocks/examples/service-detail-content';
import { ServiceDetailComposition } from '@tradenetcorp/veli-blocks/examples/service-detail-composition';
import { useVeliLanguage } from '@veli-design/react/provider';

function ServicePreview({
  mode = 'online',
  missing = false,
  ...args
}: Partial<ServiceDetailProps> & { mode?: ServiceApply['mode']; missing?: boolean }) {
  const { language } = useVeliLanguage();
  const [action, setAction] = useState('');
  const content = serviceDetailContent(language, mode, setAction);
  if (content.apply.mode === 'manual') {
    content.apply = {
      ...content.apply,
      forms: content.apply.forms.map(({ id, title, action }) => ({ id, title, action })),
    };
  }
  return (
    <>
      <p role="status" className="sr-only">
        {action ? `${action} — preview only; nothing was submitted or downloaded.` : ''}
      </p>
      <ServiceDetail
        {...content}
        {...(missing
          ? {
              description: undefined,
              provider: undefined,
              metadata: undefined,
              services: [],
              guideline: undefined,
              prerequisites: [],
              apply: {
                mode: 'online' as const,
                action: {
                  id: 'unavailable',
                  label:
                    language === 'dv'
                      ? 'އެޕްލިކޭޝަން ބޭނުމެއް ނުކުރެވޭ'
                      : 'Application unavailable',
                  isDisabled: true as const,
                  disabledReason:
                    language === 'dv'
                      ? 'އެޕްލިކޭޝަންގެ މައުލޫމާތުއަދި ލިބޭކަށް ނެތް'
                      : 'Application information is not available yet.',
                },
              },
            }
          : {})}
        {...args}
      />
    </>
  );
}

const meta = {
  title: 'Blocks/Service detail',
  component: ServiceDetail,
  parameters: { layout: 'fullscreen', docs: { source: { type: 'code' } } },
  argTypes: {
    apply: { control: false },
    guideline: { control: false },
    labels: { control: false },
    renderLink: { control: false },
    onGuidelineOpenChange: { control: false },
    isGuidelineOpen: { control: false },
    defaultGuidelineOpen: { control: false },
  },
  render: (args) => <ServicePreview {...args} />,
} satisfies Meta<typeof ServiceDetail>;
export default meta;
// The wrapper supplies required display data and localized labels from the active provider.
type Story = StoryObj<Partial<ServiceDetailProps>>;
export const Default: Story = {};
export const Manual: Story = { render: (args) => <ServicePreview {...args} mode="manual" /> };
export const External: Story = { render: (args) => <ServicePreview {...args} mode="external" /> };
export const Mixed: Story = {
  name: 'Online + external platform',
  parameters: {
    docs: {
      description: {
        story:
          'Figma’s g·Services + external variant: begin online, then continue on a provider’s platform when the selected application requires it.',
      },
    },
  },
  render: (args) => <ServicePreview {...args} mode="mixed" />,
};

// The four Figma summary variants are independent combinations of these two interactions.
export const FeesShown: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const fees = canvas.getByRole('button', { name: /Show fees|ފީތައް ބަލަން/ });
    await userEvent.click(fees);
    await expect(fees).toHaveAttribute('aria-expanded', 'true');
  },
};
export const ServicesExpanded: Story = {
  play: async ({ canvasElement }) => {
    const more = within(canvasElement).getByRole('button', { name: /^\+6 / });
    await userEvent.click(more);
    await expect(more).toHaveAttribute('aria-expanded', 'true');
  },
};
export const FeesAndServicesExpanded: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const fees = canvas.getByRole('button', { name: /Show fees|ފީތައް ބަލަން/ });
    await userEvent.click(fees);
    await userEvent.click(canvas.getByRole('button', { name: /^\+6 / }));
    await expect(fees).toHaveAttribute('aria-expanded', 'true');
  },
};
export const MissingData: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Unavailable application content: omit absent metadata and guidelines, and explain the disabled application action.',
      },
    },
  },
  render: (args) => <ServicePreview {...args} missing />,
};

export const LongApplyingContent: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'A long platform name, five steps and steps with several paragraphs. Open the dialog from the "Apply on" button; only the steps scroll, so the title and close button stay visible. Dhivehi copy is illustrative, pending translation review.',
      },
    },
  },
  render: () => {
    const { language } = useVeliLanguage();
    const content = serviceDetailContent(language, 'online');
    return (
      <ServicePreview apply={{ ...content.apply, ...serviceDetailLongApplyingContent(language) }} />
    );
  },
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('button', {
      name: /Ministry of Economic Development|އިޤްތިޞާދީ ތަރައްޤީ/,
    });
    await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
  },
};

export const SupplementaryServiceSummaries: Story = {
  render: () => {
    const { language } = useVeliLanguage();
    return <ServicePreview summaryOptions={serviceDetailSummaryOptions(language)} />;
  },
};

export const ServiceChanges: Story = {
  name: 'Service Changes',
  parameters: {
    docs: {
      description: {
        story:
          'Service changes with expandable time and fee breakdowns. Use the language toolbar to switch between English/LTR and Dhivehi/RTL. English summary content follows the desktop design; Dhivehi content is illustrative placeholder copy, pending translation and design review.',
      },
    },
  },
  render: () => {
    const { language } = useVeliLanguage();
    return language === 'dv' ? (
      <ServicePreview summaryOptions={serviceDetailSummaryOptions('dv')} />
    ) : (
      <ServiceDetail {...serviceDetailFigmaContent()} />
    );
  },
};

export const VariableFeeDetails: Story = {
  name: 'Variable fee details',
  parameters: {
    docs: {
      description: {
        story:
          'A “Varies” fee row with a Details action. The host opens the guideline with `guidelineSection` set to the matching supplementary section. Dhivehi copy is illustrative, pending translation review.',
      },
    },
  },
  render: () => {
    const { language } = useVeliLanguage();
    const [section, setSection] = useState<string | null>(null);
    return (
      <ServiceDetail
        {...serviceDetailVariableFeeContent(language, setSection)}
        isGuidelineOpen={section !== null}
        guidelineSection={section || undefined}
        onGuidelineOpenChange={(open) => setSection(open ? '' : null)}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /Show fees|ފީތައް ބައްލަވާ/ }));
    await userEvent.click(
      await canvas.findByRole('button', {
        name: /^(Details|ތަފްޞީލު) (Change directors|ޑިރެކްޓަރުން ބަދަލުކުރުން)$/,
      }),
    );
    const sheet = within(canvasElement.ownerDocument.body).getByRole('dialog');
    await waitFor(() =>
      expect(
        within(sheet).getAllByRole('link', {
          name: /Change directors|ޑިރެކްޓަރުން ބަދަލުކުރުން/,
        })[0],
      ).toHaveAttribute('aria-current', 'location'),
    );
  },
};

export const CustomComposition: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Consumer-owned availability and actions, plus an ordered guideline with multiline preparation, a fees table, core content and compact supplementary metadata cards (two, one or no values). Uses the same parts as the default wrapper. Dhivehi copy is illustrative, pending translation review.',
      },
    },
  },
  render: () => {
    const { language } = useVeliLanguage();
    return <ServiceDetailComposition key={language} language={language} />;
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole('button', { name: /Apply online|އޮންލައިންކޮށް ހުށަހެޅުން/, exact: true }),
    );
    await expect(canvas.getByRole('status')).toHaveTextContent(
      /Application selected|އެދުން ހުށަހެޅުން ހޮވިއްޖެ/,
    );
  },
};

export const Table: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Label/value table matching Figma 6607:116474 at 696px desktop width. English rows and amounts match the reference. Dhivehi copy is illustrative and pending translation review; narrow layouts are responsive adaptations.',
      },
    },
    controls: { disable: true },
  },
  render: () => {
    const { language } = useVeliLanguage();
    const rows = [
      ['register', 'Register a New Company', 'އާ ކުންފުންޏެއް ރަޖިސްޓްރީކުރުން'],
      ['directors', 'Change Directors', 'ޑިރެކްޓަރުން ބަދަލުކުރުން'],
      ['managing-director', 'Change Managing Director', 'މެނޭޖިންގ ޑިރެކްޓަރު ބަދަލުކުރުން'],
      ['secretary', 'Change Company Secretary', 'ކުންފުނީގެ ސެކްރެޓަރީ ބަދަލުކުރުން'],
      ['constitution', 'Amend Constitution', 'ޤަވާއިދު އިސްލާހުކުރުން'],
      ['name', 'Change Company Name', 'ކުންފުނީގެ ނަން ބަދަލުކުރުން'],
      ['type', 'Change Company Type', 'ކުންފުނީގެ ބާވަތް ބަދަލުކުރުން'],
      ['increase-capital', 'Increase Capital', 'ރައުސުލްމާލު އިތުރުކުރުން'],
      ['decrease-capital', 'Decrease Capital', 'ރައުސުލްމާލު ކުޑަކުރުން'],
    ];
    return (
      <div
        className="veli-service-detail-root"
        style={{ width: 'min(696px, calc(100vw - 32px))', display: 'block', padding: 0 }}
      >
        <ServiceDetailTable
          label={language === 'dv' ? 'އެޕްލިކޭޝަންގެ ބާވަތުން ނެގޭ ފީ' : 'Fees by application type'}
          items={rows.map(([id, en, dv], index) => ({
            id,
            label: language === 'dv' ? dv : en,
            value:
              language === 'dv'
                ? `${index === 0 ? '2,000' : '100'} ރުފިޔާ`
                : `MVR ${index === 0 ? '2,000' : '100'}`,
          }))}
        />
      </div>
    );
  },
};

export const GuidelineTables: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Host-authored guideline tables: a fee table using the `veli-service-detail-fee-table` class, which keeps its design at every width, and a text table whose cells keep whole words on narrow screens. Review at desktop and 360px widths. Dhivehi copy is illustrative, pending translation review.',
      },
    },
  },
  render: (args) => {
    const { language } = useVeliLanguage();
    const t = (en: string, dv: string) => (language === 'dv' ? dv : en);
    const fees = [
      ['register', t('Register a New Company', 'އާ ކުންފުންޏެއް ރަޖިސްޓްރީކުރުން'), '2,000'],
      ['directors', t('Change Directors', 'ޑިރެކްޓަރުން ބަދަލުކުރުން'), '100'],
      ['name', t('Change Company Name', 'ކުންފުނީގެ ނަން ބަދަލުކުރުން'), '100'],
    ];
    const documents = [
      [
        t('Premises', 'ތަން'),
        t(
          'Tenancy agreement or proof of ownership for the business premises, signed by every party.',
          'ވިޔަފާރި ކުރާ ތަނުގެ ކުއްޔަށް ދިނުމުގެ އެއްބަސްވުން ނުވަތަ މިލްކުވާ ކަމުގެ ލިޔުން.',
        ),
        t('Certified', 'ތަސްދީޤުކުރެވިފައި'),
      ],
      [
        t('Shareholders', 'ހިއްސާދާރުން'),
        t(
          'Identification for each shareholder and the authorised signatory.',
          'ކޮންމެ ހިއްސާދާރެއްގެ އަދި ހުއްދަ ލިބިފައިވާ ފަރާތުގެ ކާޑު.',
        ),
        t('Original', 'އަސްލު'),
      ],
    ];
    return (
      <ServicePreview
        {...args}
        defaultGuidelineOpen
        guideline={{
          title: t('Business registration guideline', 'ވިޔަފާރި ރަޖިސްޓްރީކުރުމުގެ ގައިޑްލައިން'),
          content: {
            sections: [
              {
                id: 'fees',
                title: t('Service fees', 'ޚިދުމަތުގެ ފީ'),
                body: (
                  <table className="veli-service-detail-fee-table">
                    <tbody>
                      {fees.map(([id, label, amount]) => (
                        <tr key={id}>
                          <th scope="row">{label}</th>
                          <td>{t(`MVR ${amount}`, `${amount} ރުފިޔާ`)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ),
              },
              {
                id: 'documents',
                title: t('Documents to prepare', 'ތައްޔާރުކުރަންވާ ލިޔެކިޔުންތައް'),
                body: (
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">{t('Requirement', 'ޝަރުތު')}</th>
                        <th scope="col">{t('Details', 'ތަފްސީލު')}</th>
                        <th scope="col">{t('Copy', 'ކޮޕީ')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {documents.map((cells) => (
                        <tr key={cells[0]}>
                          {cells.map((cell) => (
                            <td key={cell}>{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ),
              },
            ],
          },
        }}
      />
    );
  },
};

export const DocsPreview: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: docsPreviewParameters,
  render: (args) => (
    <DocsPreviewFrame>
      <ServicePreview {...args} />
    </DocsPreviewFrame>
  ),
};
