import { ArrowUpRightIcon, HandCoinsIcon, HourglassMediumIcon } from '@phosphor-icons/react';
import type {
  ServiceApply,
  ServiceDetailLabels,
  ServiceDetailProps,
  ServiceAction,
  ServiceGuideline,
  ServiceSummaryDetail,
} from '../src/service-detail/types';

import {
  ServiceDetailTable,
  ServiceDetailSummary,
  ServiceDetailSummaryItem,
} from '../src/service-detail/parts';

/** Shared consumer composition used by the standard and Figma-reference stories. */
function withSupplementaryGuideline(
  guideline: ServiceGuideline,
  fees: readonly ServiceSummaryDetail[],
  labels: ServiceDetailLabels,
  processingTimes: readonly string[],
): ServiceGuideline {
  const sections = guideline.content.sections ?? [];
  const registration = sections.find((section) => section.id === 'register');
  const core = sections.filter(
    (section) =>
      !['before', 'fees', 'register'].includes(section.id) &&
      !section.id.startsWith('supplementary-'),
  );
  return {
    ...guideline,
    content: {
      sections: [
        ...sections.filter((section) => section.id === 'before'),
        {
          id: 'fees',
          title: labels.fees,
          body: <ServiceDetailTable label={labels.feesByType} items={fees} />,
        },
        ...core,
        ...fees.map((fee, index) => ({
          id: `supplementary-${fee.id}`,
          title: fee.label,
          body: (
            <>
              <ServiceDetailSummary variant="compact" label={fee.label}>
                <ServiceDetailSummaryItem
                  label={labels.fees}
                  icon={<HandCoinsIcon weight="fill" className="veli-service-detail-meta-art" />}
                >
                  {fee.value}
                </ServiceDetailSummaryItem>
                <ServiceDetailSummaryItem
                  label={labels.processingTime}
                  icon={
                    <HourglassMediumIcon weight="fill" className="veli-service-detail-meta-art" />
                  }
                >
                  {processingTimes[index]}
                </ServiceDetailSummaryItem>
              </ServiceDetailSummary>
              {index === 0
                ? registration?.body
                : sections.find((section) => section.id === 'changes')?.body}
            </>
          ),
        })),
      ],
    },
  };
}

/** Fictional public-service examples. Amounts, agencies and timeframes are illustrative. */
function createServiceDetailContent(
  language: 'en' | 'dv' = 'en',
  mode: ServiceApply['mode'] = 'online',
  onAction?: (label: string) => void,
): ServiceDetailProps {
  const dv = language === 'dv';
  const text = (en: string, dhivehi: string) => (dv ? dhivehi : en);
  const labels: ServiceDetailLabels = {
    providedBy: text('Provided by', 'ޚިދުމަތް ދެއްވާ ފަރާތް'),
    serviceSummary: text('Service summary', 'ޚިދުމަތުގެ ޚުލާސާ'),
    applicationTime: text('Application time', 'ހުށަހެޅުމަށް ނަގާ ވަގުތު'),
    processingTime: text('Processing time', 'މުއާމަލާތް ނިމުމަށް ނަގާ ވަގުތު'),
    eligibility: text('Who can apply', 'ހުށަހެޅޭނެ ފަރާތް'),
    fees: text('Fees', 'ފީ'),
    feesByType: text('Fees by application type', 'އެޕްލިކޭޝަނުގެ ބާވަތުން ފީ'),
    showFees: text('Show fees', 'ފީތައް ބައްލަވާ'),
    hideFees: text('Hide fees', 'ފީތައް ފޮރުއްވާ'),
    services: text('What you can do with this service', 'މި ޚިދުމަތުން ކުރެވޭނެ ކަންތައްތައް'),
    showLess: text('Show less', 'މަދުކޮށް ދައްކަވާ'),
    moreServices: (count) => (dv ? `+${count} އިތުރު` : `+${count} more`),
    apply: text('Apply for this service', 'މި ޚިދުމަތަށް ހުށަހެޅުން'),
    applyOn: mode === 'manual' ? text('Apply', 'ހުށަހަޅުއްވާ') : text('Apply on', 'ހުށަހަޅާނީ'),
    beforeYouStart: text('Before you start', 'ފެށުމުގެ ކުރިން'),
    prerequisiteIntroduction: text('Before applying, ensure:', 'ހުށަހެޅުމުގެ ކުރިން:'),
    readGuideline: text('Read the guideline', 'ގައިޑްލައިން ކިޔުއްވާ'),
    guidelineIntroduction: text(
      'Read the guideline to prepare your documents, understand the application steps and avoid delays.',
      'ހުށަހެޅުމުގެ ކުރިން ބޭނުންވާ ލިޔެކިޔުންތަކާއި ފިޔަވަޅުތައް ބައްލަވާ.',
    ),
    guidelineUnavailable: text(
      'Service guideline is not available yet.',
      'ޚިދުމަތުގެ ގައިޑްލައިން އަދި ލިބެން ނެތް.',
    ),
    closeGuideline: text('Close guideline', 'ގައިޑްލައިން ބަންދުކުރައްވާ'),
    closeInformation: text('Close applying information', 'ހުށަހެޅުމުގެ މަޢުލޫމާތު ބަންދުކުރައްވާ'),
    guidelineContents: text('On this page', 'މި ސަފްހާގައި'),
    guidelineCaption: text('Service Guideline', 'ޚިދުމަތުގެ ގައިޑްލައިން'),
    showSummary: text('Show guideline summary', 'ގައިޑްލައިންގެ ޚުލާސާ ދައްކަވާ'),
    showFullGuideline: text('Show full guideline', 'ފުރިހަމަ ގައިޑްލައިން ދައްކަވާ'),
    summaryPending: text('Loading summary', 'ޚުލާސާ ލޯޑްވަނީ'),
    copyGuidelineLink: text('Copy guideline link', 'ގައިޑްލައިންގެ ލިންކު ކޮޕީކުރައްވާ'),
    linkCopied: text('Guideline link copied', 'ގައިޑްލައިންގެ ލިންކު ކޮޕީކުރެވިއްޖެ'),
    linkCopyFailed: text('Could not copy link', 'ލިންކު ކޮޕީނުކުރެވުނު'),
  };
  const title = text('Business registration and changes', 'ވިޔަފާރި ރަޖިސްޓްރީކުރުމާއި ބަދަލުތައް');
  const names = [
    text('Register a new business', 'އާ ވިޔަފާރިއެއް ރަޖިސްޓްރީކުރުން'),
    text('Change directors', 'ޑިރެކްޓަރުން ބަދަލުކުރުން'),
    text('Change managing director', 'މެނޭޖިންގ ޑިރެކްޓަރު ބަދަލުކުރުން'),
    text('Update shareholders', 'ހިއްސާދާރުންގެ މަޢުލޫމާތު ބަދަލުކުރުން'),
    text('Change registered address', 'ރަޖިސްޓްރީ އެޑްރެސް ބަދަލުކުރުން'),
    text('Change business activities', 'ވިޔަފާރީގެ ހަރަކާތްތައް ބަދަލުކުރުން'),
    text('Update share capital', 'ހިއްސާގެ ރައުސުލްމާލު ބަދަލުކުރުން'),
    text('Amend registration details', 'ރަޖިސްޓްރީގެ މަޢުލޫމާތު ބަދަލުކުރުން'),
    text('Request a registration extract', 'ރަޖިސްޓްރީގެ ކޮޕީއެއް އެދުން'),
  ];
  const amounts = ['2,000', '200', '250', '150', '100', '200', '100', '250', '100'];
  const fees = names.map((label, i) => ({
    id: `fee-${i}`,
    label,
    value: dv ? `${amounts[i]} ރުފިޔާ` : `MVR ${amounts[i]}`,
  }));
  const prerequisites = [
    text(
      'You are the business owner or an authorized representative with permission to submit this request.',
      'މި ހުށަހެޅުމަށް ހުއްދަ ލިބިފައިވާ ވިޔަފާރީގެ ވެރިފަރާތް ނުވަތަ މަންދޫބެއް ކަމަށްވުން.',
    ),
    text(
      'Have the registration reference ready.\nPrepare supporting documents for the change you want to make.',
      'ރަޖިސްޓްރީ ނަންބަރު ތައްޔާރުކޮށްފައިވުން.\nބޭނުންވާ ލިޔެކިޔުންތައް ތައްޔާރުކުރުން.',
    ),
  ];
  const guideline: ServiceGuideline = {
    title,
    description: text(
      'Use this guide to prepare a registration request or update an existing business record. Requirements vary with the type of application.',
      'އާ ރަޖިސްޓްރޭޝަންއަކަށް އެދުމަށް ނުވަތަ މަޢުލޫމާތު ބަދަލުކުރުމަށް މި ގައިޑްލައިން ބައްލަވާ.',
    ),
    updatedText: text(
      'Last updated on 20 October 2026',
      'އެންމެ ފަހުން ބަދަލުކުރީ 20 އޮކްޓޯބަރު 2026',
    ),
    content: {
      sections: [
        {
          id: 'before',
          headingSpacing: 'compact',
          title: labels.beforeYouStart,
          body: (
            <>
              <p>
                {text(
                  'Choose the request that best describes the change you need. Prepare clear copies of the relevant records before you begin.',
                  'ބޭނުންވާ ބަދަލަށް ފެތޭ އެދުން ހޮއްވަވާ. ފެށުމުގެ ކުރިން ލިޔެކިޔުންތަކުގެ ސާފު ކޮޕީތައް ތައްޔާރުކުރައްވާ.',
                )}
              </p>
              <ul className="veli-service-detail-prerequisites">
                {prerequisites.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </>
          ),
        },
        {
          id: 'documents',
          title: text('Documents to prepare', 'ތައްޔާރުކުރަންވާ ލިޔެކިޔުންތައް'),
          body: (
            <>
              <p>
                {text(
                  'The documents needed depend on your request. Keep related records together and ensure names and references agree across the application.',
                  'ބޭނުންވާ ލިޔެކިޔުންތައް އެދުމުގެ ބާވަތާއި ގުޅެއެވެ. ނަންތަކާއި ނަންބަރުތައް އެއްގޮތްތޯ ބައްލަވާ.',
                )}
              </p>
              <ul>
                <li>
                  {text(
                    'Proof of authority to act for the business',
                    'ވިޔަފާރީގެ ފަރާތުން ހުށަހެޅުމުގެ ހުއްދަ',
                  )}
                </li>
                <li>
                  {text(
                    'Current registration details and a description of the requested change',
                    'މިހާރުގެ ރަޖިސްޓްރީ މަޢުލޫމާތާއި ބޭނުންވާ ބަދަލު',
                  )}
                </li>
                <li>
                  {text(
                    'Supporting resolutions or other records relevant to the request',
                    'އެދުމާއި ގުޅޭ ނިންމުންތަކާއި އެހެން ލިޔެކިޔުންތައް',
                  )}
                </li>
              </ul>
            </>
          ),
        },
        {
          id: 'register',
          title: names[0],
          body: (
            <>
              <p>
                {text(
                  'Enter the proposed business name, contact address and principal activities. Add the people who will be responsible for the business and check their details carefully.',
                  'ވިޔަފާރީގެ ނަމާއި އެޑްރެހާއި ހަރަކާތްތައް ލިޔުއްވާ. ޒިންމާދާރު ފަރާތްތަކުގެ މަޢުލޫމާތު ބައްލަވާ.',
                )}
              </p>
              <p>
                {text(
                  'Review the supporting documents before submitting. If additional information is requested, respond using the contact method provided in your application.',
                  'ހުށަހެޅުމުގެ ކުރިން ލިޔެކިޔުންތައް ބައްލަވާ. އިތުރު މަޢުލޫމާތު އެދިއްޖެނަމަ ޖަވާބު ދެއްވާ.',
                )}
              </p>
            </>
          ),
        },
        {
          id: 'changes',
          title: text('Update an existing registration', 'ރަޖިސްޓްރީ މަޢުލޫމާތު ބަދަލުކުރުން'),
          body: (
            <>
              <p>
                {text(
                  'Identify the registration record and select the details you want to change. Describe each change clearly and attach records that support it.',
                  'ރަޖިސްޓްރީ ރެކޯޑު ހޮއްވަވާ. ބޭނުންވާ ބަދަލުތައް ސާފުކޮށް ލިޔެ ލިޔެކިޔުންތައް ހިމަނާލައްވާ.',
                )}
              </p>
              <p>
                {text(
                  'For changes affecting several people or business activities, check that all required approvals are included. Keep a copy of the completed request for your records.',
                  'އެތައް ފަރާތަކަށް އަސަރުކުރާ ބަދަލުތަކަށް ބޭނުންވާ ހުއްދަތައް ހިމެނޭތޯ ބައްލަވާ. އެދުމުގެ ކޮޕީއެއް ބަހައްޓަވާ.',
                )}
              </p>
            </>
          ),
        },
        {
          id: 'apply',
          title: text('How to apply', 'ހުށަހެޅޭނެ ގޮތް'),
          body: (
            <ol>
              <li>
                {text(
                  'Choose the application type and prepare the required documents.',
                  'އެދުމުގެ ބާވަތް ހޮއްވަވާ. ލިޔެކިޔުންތައް ތައްޔާރުކުރައްވާ.',
                )}
              </li>
              <li>
                {text(
                  'Complete the application and review all information.',
                  'އެދުން ފުރުއްވާ. މަޢުލޫމާތު ބައްލަވާ.',
                )}
              </li>
              <li>
                {text(
                  'Submit through the channel specified by the service provider.',
                  'ޚިދުމަތް ދޭ ފަރާތުން ބަޔާންކުރާ ގޮތަށް ހުށަހަޅާ.',
                )}
              </li>
            </ol>
          ),
        },
        {
          id: 'after',
          title: text('After you apply', 'ހުށަހެޅުމަށްފަހު'),
          body: (
            <p>
              {text(
                'Keep the acknowledgement or reference supplied by the provider. Use it when asking about your request and provide any additional information requested.',
                'ޚިދުމަތް ދޭ ފަރާތުން ދޭ ރެފަރެންސް ނަންބަރު ބަހައްޓަވާ. އެދުމާއި ގުޅޭ ސުވާލުތަކުގައި އެ ނަންބަރު ބޭނުންކުރައްވާ.',
              )}
            </p>
          ),
        },
        {
          id: 'time',
          title: text('How long will it take?', 'ކިހާ ވަގުތެއް ނަގާނެތޯ؟'),
          body: (
            <p>
              {text(
                'Allow 1 to 5 working days for this illustrative request. The provider will confirm the actual timeframe and whether more information is needed.',
                'މި މިސާލުގައި 1 އިން 5 މަސައްކަތު ދުވަހެއް ނަގާނެއެވެ. އަސްލު ވަގުތު ޚިދުމަތް ދޭ ފަރާތުން ކަށަވަރުކުރާނެއެވެ.',
              )}
            </p>
          ),
        },
      ],
    },
    summary: {
      content: (
        <p>
          {text(
            'Prepare your registration reference, proof of authority and supporting documents. Select the request you need, check the applicable fee and review the information before submitting.',
            'ރަޖިސްޓްރީ ނަންބަރާއި ހުއްދައާއި ލިޔެކިޔުންތައް ތައްޔާރުކުރައްވާ. ފީއާއި މަޢުލޫމާތު ބަލައި ހުށަހަޅާ.',
          )}
        </p>
      ),
    },
    onCopyLink: () => navigator.clipboard.writeText(window.location.href),
  };
  function action(
    id: string,
    label: string,
    extra: {
      appearance?: ServiceAction['appearance'];
      trailingIcon?: ServiceAction['trailingIcon'];
    } = {},
  ): ServiceAction {
    return onAction
      ? { id, label, onPress: () => onAction(label), ...extra }
      : {
          id,
          label,
          isDisabled: true,
          disabledReason: text(
            'Interactive preview only. No application will be submitted.',
            'މިއީ މިސާލެކެވެ. އެދުމެއް ހުށަނުހެޅޭނެއެވެ.',
          ),
          ...extra,
        };
  }
  const steps =
    mode === 'manual'
      ? [
          {
            id: 'download',
            title: text('Download and complete the form', 'ފޯމު ޑައުންލޯޑްކޮށް ފުރުއްވާ'),
            description: text(
              'Choose the application or cancellation form and complete the relevant sections.',
              'އެދުމުގެ ނުވަތަ ކެންސަލްކުރުމުގެ ފޯމު ހޮވައި ފުރުއްވާ.',
            ),
          },
          {
            id: 'submit',
            title: text('Submit to the service provider', 'ޚިދުމަތް ދޭ ފަރާތަށް ހުށަހަޅާ'),
            description: text(
              'Follow the submission instructions supplied with your form and keep a copy for your records.',
              'ފޯމާއެކު ދީފައިވާ އިރުޝާދަށް ތަބާވެ ހުށަހަޅާ. ކޮޕީއެއް ބަހައްޓަވާ.',
            ),
          },
        ]
      : mode === 'external'
        ? [
            {
              id: 'start',
              title: text('Continue to the service portal', 'ޚިދުމަތުގެ ޕޯޓަލަށް ދުރުވާ'),
              description: text(
                'Select Start to continue on the provider’s portal.',
                'ޚިދުމަތް ދޭ ފަރާތުގެ ޕޯޓަލަށް ދިއުމަށް ފައްޓަވާ ފިތާލައްވާ.',
              ),
            },
            {
              id: 'follow',
              title: text('Follow the portal instructions', 'ޕޯޓަލްގެ އިރުޝާދަށް ތަބާވެ ހުށަހަޅާ'),
              description: text(
                'The provider manages the application and any follow-up on that platform.',
                'އެ ޕޯޓަލްގައި އެދުމާއި އެދުމުގެ ކުރިއެރުން ބައްލަވާ.',
              ),
            },
          ]
        : [
            {
              id: 'choose',
              title: text('Choose your application', 'އެދުމުގެ ބާވަތް ހޮއްވަވާ'),
              description: text(
                'Select the type of registration or change you need.',
                'ބޭނުންވާ ރަޖިސްޓްރޭޝަން ނުވަތަ ބަދަލު ހޮއްވަވާ.',
              ),
            },
            ...(mode === 'mixed'
              ? [
                  {
                    id: 'continue',
                    title: text(
                      'Continue on another platform if needed',
                      'ބޭނުންވެއްޖެނަމަ އެހެން ޕޯޓަލަކުން ކުރިއަށް ދުރުވާ',
                    ),
                    description: text(
                      'Some application types continue on a provider’s platform. Follow the instructions for your selection.',
                      'ބައެއް އެދުންތައް އެހެން ޕޯޓަލަކަށް ގެންދާނެއެވެ. ހޮވާފައިވާ އެދުމުގެ އިރުޝާދަށް ތަބާވެ ހުށަހަޅާ.',
                    ),
                  },
                ]
              : []),
            {
              id: 'review',
              title: text('Review and submit', 'މަޢުލޫމާތު ބަލައި ހުށަހަޅާ'),
              description: text(
                'Check the details and supporting documents before sending the request.',
                'އެދުން ފޮނުވުމުގެ ކުރިން މަޢުލޫމާތާއި ލިޔެކިޔުންތައް ބައްލަވާ.',
              ),
            },
            {
              id: 'keep',
              title: text('Keep your application reference', 'އެދުމުގެ ނަންބަރު ބަހައްޓަވާ'),
              description: text(
                'Use the reference supplied by the provider for any follow-up.',
                'އެދުމާއި ގުޅޭ ސުވާލުތަކުގައި ރެފަރެންސް ނަންބަރު ބޭނުންކުރައްވާ.',
              ),
            },
          ];
  const base = {
    platform: {
      name:
        mode === 'manual'
          ? text('Manually', 'މެނުއަލްކޮށް')
          : mode === 'external'
            ? text('Business Services Portal', 'ވިޔަފާރީގެ ޚިދުމަތުގެ ޕޯޓަލް')
            : text('Public Services', 'އާންމު ޚިދުމަތް'),
    },
    information: { title: text('How to apply', 'ހުށަހެޅޭނެ ގޮތް'), steps },
    notice:
      mode === 'online'
        ? undefined
        : mode === 'manual'
          ? {
              title: text(
                'Submit the completed form to the service provider',
                'ފުރާފައިވާ ފޯމު ޚިދުމަތް ދޭ ފަރާތަށް ހުށަހަޅާ',
              ),
              description: text(
                'Download the appropriate form and follow its submission instructions.',
                'ބޭނުންވާ ފޯމު ޑައުންލޯޑްކޮށް އިރުޝާދަށް ތަބާވެ ހުށަހަޅާ.',
              ),
            }
          : mode === 'external'
            ? {
                title: text(
                  'This service continues on another platform',
                  'މި ޚިދުމަތް އެހެން ޕޯޓަލަކުން ކުރިއަށް ގެންދަވާ',
                ),
                description: text(
                  'Complete the application and follow up with the provider on its own portal.',
                  'އެދުން ފުރުމަށާއި ކުރިއެރުން ބެލުމަށް ޚިދުމަތް ދޭ ފަރާތުގެ ޕޯޓަލް ބޭނުންކުރައްވާ.',
                ),
              }
            : {
                title: text(
                  'You may continue on an external platform',
                  'އެހެން ޕޯޓަލަކަށް ދިއުމަށް ޖެހިދާނެ',
                ),
                description: text(
                  'Some applications continue on a provider’s platform. Check the instructions for the option you select.',
                  'ބައެއް އެދުންތައް އެހެން ޕޯޓަލަކުން ކުރިއަށް ގެންދަވާން ޖެހޭނެއެވެ. ހޮވާފައިވާ ބާވަތުގެ އިރުޝާދު ބައްލަވާ.',
                ),
              },
  };
  return {
    title,
    labels,
    description: text(
      'Create a new business registration or update directors, ownership, address and business activities.',
      'އާ ވިޔަފާރިއެއް ރަޖިސްޓްރީކުރުން ނުވަތަ ޑިރެކްޓަރުން، ވެރިފަރާތް، އެޑްރެސް އަދި ހަރަކާތްތައް ބަދަލުކުރުން.',
    ),
    provider: { name: text('Business Registration Office', 'ވިޔަފާރި ރަޖިސްޓްރީ އޮފީސް') },
    metadata: {
      applicationTime: text('About 15 minutes', '15 މިނެޓް ހާއެއް'),
      processingTime: text('1 to 5 working days', '1 އިން 5 މަސައްކަތު ދުވަސް'),
      eligibility: text(
        'Authorized business representatives',
        'ހުއްދަ ލިބިފައިވާ ވިޔަފާރީގެ މަންދޫބުން',
      ),
      feeSummary: dv ? '100 – 2,000 ރުފިޔާ' : 'MVR 100 – 2,000',
      fees,
    },
    services: mode === 'external' ? [] : names.map((name, i) => ({ id: `service-${i}`, name })),
    prerequisites,
    guideline,
    apply:
      mode === 'manual'
        ? {
            ...base,
            mode,
            forms: [
              {
                id: 'application',
                title: text(
                  'Business registration application',
                  'ވިޔަފާރި ރަޖިސްޓްރީކުރުމުގެ އެދުން',
                ),
                fileMeta: 'PDF · 240 KB',
                action: action('application', text('Download Form', 'ފޯމު ޑައުންލޯޑްކުރައްވާ')),
                guideline: {
                  title: text('Completing the registration form', 'ރަޖިސްޓްރީ ފޯމު ފުރުން'),
                  content: {
                    body: (
                      <p>
                        {text(
                          'Complete each applicable section, attach the supporting records and follow the submission instructions on the form.',
                          'ބޭނުންވާ ބައިތައް ފުރައި ލިޔެކިޔުންތައް ހިމަނާލައްވާ. ފޯމުގެ އިރުޝާދަށް ތަބާވެ ހުށަހަޅާ.',
                        )}
                      </p>
                    ),
                  },
                },
              },
              {
                id: 'cancellation',
                title: text(
                  'Registration cancellation request',
                  'ރަޖިސްޓްރީ ކެންސަލްކުރުމުގެ އެދުން',
                ),
                fileMeta: 'PDF · 180 KB',
                action: action(
                  'cancellation',
                  text('Download Cancellation Form', 'ކެންސަލްކުރުމުގެ ފޯމު ޑައުންލޯޑްކުރައްވާ'),
                  { appearance: 'transparent' },
                ),
                guideline: {
                  title: text('Completing the cancellation form', 'ކެންސަލްކުރުމުގެ ފޯމު ފުރުން'),
                  content: {
                    body: (
                      <p>
                        {text(
                          'Include the registration reference and reason for cancellation. The provider will explain any additional steps.',
                          'ރަޖިސްޓްރީ ނަންބަރާއި ކެންސަލްކުރާ ސަބަބު ހިމަނާލައްވާ. އިތުރު ފިޔަވަޅުތައް ޚިދުމަތް ދޭ ފަރާތުން ބަޔާންކުރާނެއެވެ.',
                        )}
                      </p>
                    ),
                  },
                },
              },
            ],
          }
        : {
            ...base,
            mode,
            action: action(
              'start',
              text('Start', 'ފައްޓަވާ'),
              mode === 'external'
                ? { trailingIcon: <ArrowUpRightIcon weight="bold" size={20} /> }
                : {},
            ),
          },
  };
}

/** Compose the standard guideline once from its original authored sections. */
export function serviceDetailContent(
  language: 'en' | 'dv' = 'en',
  mode: ServiceApply['mode'] = 'online',
  onAction?: (label: string) => void,
): ServiceDetailProps {
  const content = createServiceDetailContent(language, mode, onAction);
  const fees = content.metadata!.fees!;
  return {
    ...content,
    guideline: withSupplementaryGuideline(
      content.guideline!,
      fees,
      content.labels,
      supplementaryProcessingTimes(language, fees),
    ),
  };
}

function supplementaryProcessingTimes(
  language: 'en' | 'dv',
  fees: readonly ServiceSummaryDetail[],
) {
  return fees.map((_, index) =>
    language === 'dv'
      ? index === 0
        ? 'އެ މަސައްކަތު ދުވަހު'
        : '5 މަސައްކަތު ދުވަސް'
      : index === 0
        ? 'Same working day'
        : '5 working days',
  );
}

/** A "Varies" fee whose Details action asks the host to open its guideline section. */
export function serviceDetailVariableFeeContent(
  language: 'en' | 'dv',
  onDetails: (guidelineSection: string) => void,
): ServiceDetailProps {
  const content = createServiceDetailContent(language);
  const dv = language === 'dv';
  const fees = content.metadata!.fees!.map((fee, index) =>
    index === 1
      ? {
          ...fee,
          value: dv ? 'ތަފާތުވޭ' : 'Varies',
          action: {
            label: dv ? 'ތަފްޞީލު' : 'Details',
            onPress: () => onDetails(`supplementary-${fee.id}`),
          },
        }
      : fee,
  );
  return {
    ...content,
    metadata: { ...content.metadata, fees },
    guideline: withSupplementaryGuideline(
      content.guideline!,
      fees,
      content.labels,
      supplementaryProcessingTimes(language, fees),
    ),
  };
}

/** Optional illustrative breakdowns; production consumers supply localized service data. */
export function serviceDetailSummaryOptions(
  language: 'en' | 'dv' = 'en',
): ServiceDetailProps['summaryOptions'] {
  const content = serviceDetailContent(language);
  const dv = language === 'dv';
  return {
    applicationTime: {
      information: {
        label: content.labels.applicationTime,
        content: dv
          ? 'ހުށަހެޅުމަށް ނަގާ ވަގުތު ޚިދުމަތާއެކު ތަފާތުވެދާނެ.'
          : 'The time needed to complete the application varies by service.',
      },
      details: content.services?.map((service, index) => ({
        id: service.id,
        label: service.name,
        value: dv ? `${index === 0 ? 15 : 5} މިނެޓް` : `${index === 0 ? 15 : 5} minutes`,
      })),
    },
    processingTime: {
      information: {
        label: content.labels.processingTime,
        content: dv
          ? 'ހުށަހެޅުމަށްފަހު މުއާމަލާތް ނިމުމަށް ނަގާ ވަގުތު.'
          : 'How long we usually take to process your application after you submit it. We may contact you if we need more information.',
      },
      details: content.services?.map((service, index) => ({
        id: service.id,
        label: service.name,
        value: dv
          ? `${index === 0 ? 5 : 1} މަސައްކަތު ދުވަސް`
          : index === 0
            ? '5 working days'
            : '1 working day',
      })),
    },
  };
}

/** Desktop English reference data from Figma 9224:74489; not a production service catalogue. */
export function serviceDetailFigmaContent(): ServiceDetailProps {
  const content = createServiceDetailContent('en');
  const names = [
    'Register a New Company',
    'Change Directors',
    'Change Managing Director',
    'Change Company Secretary',
    'Amend Constitution',
    'Change Company Name',
    'Change Company Type',
    'Increase Capital',
    'Decrease Capital',
  ];
  const details = (values: readonly string[]) =>
    names.map((label, index) => ({ id: `reference-${index}`, label, value: values[index] }));
  return {
    ...content,
    labels: { ...content.labels, applicationTime: 'Time to apply' },
    guideline: withSupplementaryGuideline(
      content.guideline!,
      details(names.map((_, index) => (index === 0 ? 'MVR 2,000' : 'MVR 100'))),
      content.labels,
      [
        '5 working days',
        '8 hours',
        '5 working days',
        '15 minutes',
        ...Array<string>(5).fill('5 minutes'),
      ],
    ),
    metadata: {
      applicationTime: 'Up to 15 minutes',
      processingTime: '1 to 5 working days',
      eligibility: 'Businesses & Individuals',
      feeSummary: 'MVR 100 – 2,000',
      fees: details(names.map((_, index) => (index === 0 ? 'MVR 2,000' : 'MVR 100'))),
    },
    services: names.map((name, index) => ({ id: `reference-${index}`, name })),
    summaryOptions: {
      applicationTime: {
        information: {
          label: 'About time to apply',
          content:
            'About how long it takes to fill in the form and attach your documents. Have your documents ready to finish faster.',
        },
        details: details(names.map((_, index) => (index === 3 ? '15 minutes' : '5 minutes'))),
      },
      processingTime: {
        information: {
          label: 'About processing time',
          content:
            'How long we usually take to process your application after you submit it. We may contact you if we need more information.',
        },
        details: details([
          '5 working days',
          '8 hours',
          '5 working days',
          '15 minutes',
          ...Array<string>(5).fill('5 minutes'),
        ]),
      },
    },
  };
}

/** Applying content that exercises a long platform name, five steps and multi-paragraph steps. */
export function serviceDetailLongApplyingContent(
  language: 'en' | 'dv' = 'en',
): Pick<ServiceApply, 'platform' | 'information'> {
  const dv = language === 'dv';
  const text = (en: string, dhivehi: string) => (dv ? dhivehi : en);
  return {
    platform: {
      name: text(
        'Ministry of Economic Development Business Registration Portal',
        'އިޤްތިޞާދީ ތަރައްޤީއާ ބެހޭ ވުޒާރާގެ ވިޔަފާރި ރަޖިސްޓްރީކުރާ ޕޯޓަލް',
      ),
    },
    information: {
      title: text('How applying works', 'ހުށަހެޅުން ކުރިއަށް ދާ ގޮތް'),
      steps: [
        {
          id: 'choose',
          title: text('Choose your application', 'އެދުމުގެ ބާވަތް ހޮއްވަވާ'),
          description: [
            text(
              'Select the type of registration or change you need.',
              'ބޭނުންވާ ރަޖިސްޓްރޭޝަން ނުވަތަ ބަދަލު ހޮއްވަވާ.',
            ),
            text(
              'If you are not sure which application applies, read the guideline before you continue.',
              'ކޮން އެދުމެއްކަން ނޭނގޭނަމަ، ކުރިއަށް ދިއުމުގެ ކުރިން ގައިޑްލައިން ކިޔުއްވާ.',
            ),
          ],
        },
        {
          id: 'sign-in',
          title: text('Sign in to the portal', 'ޕޯޓަލަށް ސައިން އިން ކުރައްވާ'),
          description: text(
            'Use your eFaas account. A business representative must have authority to act for the business.',
            'އީފާސް އެކައުންޓް ބޭނުންކުރައްވާ. ވިޔަފާރީގެ ފަރާތުން ޢަމަލުކުރުމުގެ ބާރު ލިބިފައިވާ ފަރާތެއް ވާން ޖެހޭނެ.',
          ),
        },
        {
          id: 'fill',
          title: text('Fill in the application', 'އެދުމުގެ ފޯމު ފުރުއްވާ'),
          description: [
            text(
              'Complete every required field and upload clear copies of the supporting documents.',
              'ހުރިހާ ލާޒިމު ބައިތައް ފުރުއްވައި ލިޔެކިޔުންތަކުގެ ސާފު ކޮޕީތައް އަޕްލޯޑް ކުރައްވާ.',
            ),
            text(
              'You can save a draft and return later. Drafts are kept for 30 days.',
              'ޑްރާފްޓެއް ރައްކާކޮށް ފަހުން އަނބުރާ ވަޑައިގެންނެވިދާނެ. ޑްރާފްޓް 30 ދުވަހު ރައްކާކުރެވޭނެ.',
            ),
            text(
              'Applications with missing documents are returned without processing.',
              'ލިޔެކިޔުން ނެތް އެދުންތައް ޢަމަލު ނުކޮށް އަނބުރާ ފޮނުވޭނެ.',
            ),
          ],
        },
        {
          id: 'pay',
          title: text('Pay the fee', 'ފީ ދައްކަވާ'),
          description: text(
            'Pay online by card or bank transfer. The fee depends on the application type.',
            'ކާޑު ނުވަތަ ބޭންކް ޓްރާންސްފަރ މެދުވެރިކޮށް އޮންލައިންކޮށް ފީ ދައްކަވާ.',
          ),
        },
        {
          id: 'track',
          title: text('Track your application', 'އެދުމުގެ ހާލަތު ބައްލަވާ'),
          description: [
            text(
              'Keep the reference supplied by the provider for any follow-up.',
              'ޚިދުމަތް ދޭ ފަރާތުން ދޭ ރެފަރެންސް ނަންބަރު ބަހައްޓަވާ.',
            ),
            text(
              'The provider will contact you if more information is needed.',
              'އިތުރު މަޢުލޫމާތު ބޭނުންވެއްޖެނަމަ ޚިދުމަތް ދޭ ފަރާތުން ގުޅުއްވާނެ.',
            ),
          ],
        },
      ],
    },
  };
}
