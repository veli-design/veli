'use client';

import { useId, type ReactNode } from 'react';
import { Button as AriaButton, DialogTrigger, Heading } from 'react-aria-components';
import { InfoIcon, XIcon } from '@phosphor-icons/react';
import type { ServiceApply, ServiceDetailProps } from './types';
import { DialogSurface } from './dialog-surface';

export type ServiceDetailApplyingInformationProps = {
  title: string;
  /** Inline, non-interactive content inside the accessible trigger button. */
  trigger: ReactNode;
  children: ReactNode;
  closeLabel: string;
  dialogClassName?: string;
  overlayClassName?: string;
};

export function ServiceDetailApplyingInformation({
  title,
  trigger,
  children,
  closeLabel,
  dialogClassName,
  overlayClassName,
}: ServiceDetailApplyingInformationProps) {
  const descriptionId = useId();
  const titleId = useId();
  return (
    <DialogTrigger>
      <AriaButton
        className="veli-service-detail-platform-trigger"
        aria-haspopup="dialog"
        aria-describedby={descriptionId}
      >
        {trigger}
        <InfoIcon
          aria-hidden
          weight="fill"
          className="veli-service-detail-small-icon veli-service-detail-platform-info-icon"
        />
      </AriaButton>
      <span id={descriptionId} className="veli-service-detail-sr-only">
        {title}
      </span>
      <DialogSurface dialogClassName={dialogClassName} overlayClassName={overlayClassName}>
        <div className="veli-service-detail-dialog-header">
          <Heading slot="title" id={titleId}>
            {title}
          </Heading>
          <AriaButton
            slot="close"
            className="veli-service-detail-close-button"
            aria-label={closeLabel}
          >
            <XIcon aria-hidden className="veli-service-detail-small-icon" />
          </AriaButton>
        </div>
        {/* Only the content scrolls, so the title and close control stay visible. */}
        <div
          className="veli-service-detail-dialog-scroll"
          role="region"
          aria-labelledby={titleId}
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
        >
          {children}
        </div>
      </DialogSurface>
    </DialogTrigger>
  );
}

export function ApplyingInfoDialog({
  information,
  platform,
  labels,
  dialogClassName,
  overlayClassName,
}: {
  information: NonNullable<ServiceApply['information']>;
  platform: ServiceApply['platform'];
  labels: ServiceDetailProps['labels'];
  dialogClassName?: string;
  overlayClassName?: string;
}) {
  return (
    <ServiceDetailApplyingInformation
      title={information.title}
      trigger={
        <>
          <span>{labels.applyOn}</span>
          {platform?.logo}
          <strong>{platform?.name ?? information.title}</strong>
        </>
      }
      closeLabel={labels.closeInformation}
      dialogClassName={dialogClassName}
      overlayClassName={overlayClassName}
    >
      <ol className="veli-service-detail-steps">
        {information.steps.map((step, index) => (
          <li key={step.id} className="veli-service-detail-step">
            <span className="veli-service-detail-step-rail" aria-hidden>
              <span className="veli-service-detail-step-number">
                <StepNumberIcon value={index + 1} />
              </span>
              {index < information.steps.length - 1 && (
                <span className="veli-service-detail-step-connector" />
              )}
            </span>
            <div className="veli-service-detail-step-content">
              <h3 className="veli-service-detail-step-title">{step.title}</h3>
              <div className="veli-service-detail-step-description">
                {(typeof step.description === 'string' ? [step.description] : step.description).map(
                  (paragraph, paragraphIndex) => (
                    <p key={paragraphIndex} className="veli-service-detail-body-text">
                      {paragraph}
                    </p>
                  ),
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </ServiceDetailApplyingInformation>
  );
}

/** Phosphor NumberCircle geometry, drawn for any step count. */
function StepNumberIcon({ value }: { value: number }) {
  return (
    <svg viewBox="0 0 256 256" className="veli-service-detail-step-icon" aria-hidden>
      <circle cx="128" cy="128" r="96" fill="none" stroke="currentColor" strokeWidth="16" />
      <text
        x="128"
        y="128"
        className="veli-service-detail-step-icon-number"
        data-digits={String(value).length > 1 ? 'multiple' : undefined}
        textAnchor="middle"
        dominantBaseline="central"
        fill="currentColor"
      >
        {value}
      </text>
    </svg>
  );
}
