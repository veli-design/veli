'use client';

import { Component, lazy, Suspense, type ComponentProps, type ReactNode } from 'react';
import type { ErrorArtwork } from './error-artwork';
import { ErrorArtworkFrame } from './error-artwork-frame';

const Artwork = lazy(() =>
  import('./error-artwork').then(({ ErrorArtwork }) => ({ default: ErrorArtwork })),
);

// An unavailable chunk must not take error copy or recovery actions down with it.
class ArtworkBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function LazyErrorArtwork(props: ComponentProps<typeof ErrorArtwork>) {
  const placeholder = <ErrorArtworkFrame kind={props.kind} ready={false} />;
  return (
    <ArtworkBoundary fallback={placeholder}>
      <Suspense fallback={placeholder}>
        <Artwork {...props} />
      </Suspense>
    </ArtworkBoundary>
  );
}
