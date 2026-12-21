export type AlertIntent = 'neutral' | 'info' | 'positive' | 'cautious' | 'warning' | 'danger';

// Vivid aliases keep legacy React on its original palette when only Tokens is upgraded.
// The fallback keeps newer components readable with older supported Tokens.
export const alertIntentClasses = {
  neutral: {
    light: 'bg-alert-light-neutral-bg',
    highContrast: 'bg-alert-high-contrast-neutral-bg',
    icon: 'text-alert-light-neutral-icon',
    foreground: 'text-alert-high-contrast-neutral-foreground',
    description: 'text-alert-high-contrast-neutral-description',
  },
  info: {
    light: 'bg-alert-light-info-bg',
    highContrast: 'bg-alert-high-contrast-info-bg',
    icon: 'text-alert-light-info-icon',
    foreground: 'text-alert-high-contrast-info-foreground',
    description: 'text-alert-high-contrast-info-description',
  },
  positive: {
    light: 'bg-alert-light-positive-bg',
    highContrast: 'bg-alert-high-contrast-positive-bg',
    icon: 'text-alert-light-positive-icon',
    foreground: 'text-alert-high-contrast-positive-foreground',
    description: 'text-alert-high-contrast-positive-description',
  },
  cautious: {
    light: 'bg-alert-light-cautious-bg',
    highContrast:
      'bg-[var(--veli-color-alert-high-contrast-vivid-cautious-bg,var(--veli-color-alert-high-contrast-cautious-bg))]',
    icon: 'text-alert-light-cautious-icon',
    foreground:
      'text-[color:var(--veli-color-alert-high-contrast-vivid-cautious-foreground,var(--veli-color-alert-high-contrast-cautious-foreground))]',
    description:
      'text-[color:var(--veli-color-alert-high-contrast-vivid-cautious-description,var(--veli-color-alert-high-contrast-cautious-description))]',
  },
  warning: {
    light: 'bg-alert-light-warning-bg',
    highContrast:
      'bg-[var(--veli-color-alert-high-contrast-vivid-warning-bg,var(--veli-color-alert-high-contrast-warning-bg))]',
    icon: 'text-alert-light-warning-icon',
    foreground:
      'text-[color:var(--veli-color-alert-high-contrast-vivid-warning-foreground,var(--veli-color-alert-high-contrast-warning-foreground))]',
    description:
      'text-[color:var(--veli-color-alert-high-contrast-vivid-warning-description,var(--veli-color-alert-high-contrast-warning-description))]',
  },
  danger: {
    light: 'bg-alert-light-danger-bg',
    highContrast: 'bg-alert-high-contrast-danger-bg',
    icon: 'text-alert-light-danger-icon',
    foreground: 'text-alert-high-contrast-danger-foreground',
    description: 'text-alert-high-contrast-danger-description',
  },
} satisfies Record<
  AlertIntent,
  Record<'light' | 'highContrast' | 'icon' | 'foreground' | 'description', string>
>;

/** Bright high-contrast surfaces use their own accessible ghost-control foreground. */
export function alertHighContrastGhostForeground(intent: AlertIntent): string | undefined {
  return intent === 'cautious' || intent === 'warning'
    ? alertIntentClasses[intent].foreground
    : undefined;
}

/** Override only controls on vivid Light surfaces; older Tokens and Dark keep their defaults. */
const vividControlClasses = {
  cautious: {
    focus:
      'not-dark:not-forced-colors:focus-visible:[outline-color:var(--veli-color-alert-high-contrast-vivid-cautious-foreground,var(--veli-color-button-onhighcontrast-focus))]!',
    ghost:
      'not-dark:not-forced-colors:text-[color:var(--veli-color-alert-high-contrast-vivid-cautious-foreground,var(--veli-color-button-onhighcontrast-secondary-transparent-foreground))]!',
  },
  warning: {
    focus:
      'not-dark:not-forced-colors:focus-visible:[outline-color:var(--veli-color-alert-high-contrast-vivid-warning-foreground,var(--veli-color-button-onhighcontrast-focus))]!',
    ghost:
      'not-dark:not-forced-colors:text-[color:var(--veli-color-alert-high-contrast-vivid-warning-foreground,var(--veli-color-button-onhighcontrast-secondary-transparent-foreground))]!',
  },
} as const;

export function alertVividControlClasses(intent: AlertIntent) {
  return intent === 'cautious' || intent === 'warning' ? vividControlClasses[intent] : undefined;
}
