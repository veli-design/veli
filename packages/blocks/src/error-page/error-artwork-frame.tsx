import type { ReactNode } from 'react';
import type { ErrorPageKind } from './types';

const compactClasses: Record<ErrorPageKind, string> = {
  '404': 'aspect-[740/331]',
  '500': 'max-w-[302px] aspect-[302/315]',
  '503': 'max-w-[314px] aspect-[314/321]',
  '403': 'max-w-[302px] aspect-[302/316]',
  '401': 'max-w-[315px] aspect-[315/323]',
  offline: 'max-w-[336px] aspect-[336/289]',
};
// Shared responsive dimensions for the mounted canvas and its lazy placeholder.
export function ErrorArtworkFrame({
  kind,
  ready,
  children,
}: {
  kind: ErrorPageKind;
  ready: boolean;
  children?: ReactNode;
}) {
  return (
    <div
      className="veli-error-artwork @container relative mt-12 w-full md:mt-11"
      data-ready={ready}
      aria-hidden={children == null || undefined}
    >
      <div
        className={`relative mx-auto w-full ${compactClasses[kind]} @[768px]:aspect-[936/380] @[768px]:max-w-none`}
      >
        {children}
      </div>
    </div>
  );
}
