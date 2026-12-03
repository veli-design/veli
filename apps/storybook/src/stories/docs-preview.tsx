import type { ReactNode } from 'react';

// DocsPreview stories are screenshotted for the docs block pages
// (apps/web/scripts/capture-block-screenshots.mjs). Keep them static;
// their `!dev` tag hides them from the sidebar.
export const docsPreviewParameters = {
  layout: 'fullscreen',
  veliProvider: { language: 'en' },
} as const;

const bar = 'rounded-full bg-[var(--veli-color-border-base-muted)]';

function GhostLines({ widths }: { widths: string[] }) {
  return (
    <div className="flex flex-col gap-3">
      {widths.map((width, index) => (
        <div key={index} className={`h-3 ${bar}`} style={{ width }} />
      ))}
    </div>
  );
}

function GhostCard() {
  return (
    <div className="flex flex-col gap-4 rounded-3xl bg-surface-raised p-6">
      <div className={`h-4 w-2/5 ${bar}`} />
      <GhostLines widths={['92%', '78%', '54%']} />
    </div>
  );
}

export function GhostPage({
  className = '',
  cards = 6,
  heading = true,
}: {
  className?: string;
  cards?: number;
  heading?: boolean;
}) {
  return (
    <div aria-hidden className={`flex flex-col gap-10 ${className}`}>
      {heading && (
        <div className="flex max-w-2xl flex-col gap-5">
          <div className={`h-3 w-28 ${bar}`} />
          <div className={`h-8 w-3/4 ${bar}`} />
          <GhostLines widths={['100%', '86%']} />
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: cards }, (_, index) => (
          <GhostCard key={index} />
        ))}
      </div>
    </div>
  );
}

export function GhostAppBar({ end }: { end?: ReactNode }) {
  return (
    <div className="flex h-20 shrink-0 items-center justify-between gap-6 px-5 sm:px-10">
      <div aria-hidden className="flex items-center gap-10">
        <div className={`h-6 w-24 ${bar}`} />
        <div className="flex gap-6 max-sm:hidden">
          {[56, 64, 48].map((width) => (
            <div key={width} className={`h-3 ${bar}`} style={{ width }} />
          ))}
        </div>
      </div>
      {end}
    </div>
  );
}

export function DocsPreviewFrame({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`relative flex h-screen w-full flex-col overflow-hidden bg-surface-base ${className}`}
    >
      {children}
    </div>
  );
}
