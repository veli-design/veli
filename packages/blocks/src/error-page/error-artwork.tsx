'use client';

import { useEffect, useRef, useState } from 'react';
import { useVeliColorScheme } from '@veli-design/react/provider';
import { createErrorArtwork, type BakedArtwork } from './error-artwork-engine';
import offlineArtwork from './artwork-data/offline';
import type { ErrorPageArtworkLabels, ErrorPageKind } from './types';
import { ErrorArtworkFrame } from './error-artwork-frame';

const loaders = {
  '401': () => import('./artwork-data/401'),
  '403': () => import('./artwork-data/403'),
  '404': () => import('./artwork-data/404'),
  '500': () => import('./artwork-data/500'),
  '503': () => import('./artwork-data/503'),
  offline: () => Promise.resolve({ default: offlineArtwork }),
};
const focusClass =
  'outline-none focus-visible:ring-2 focus-visible:ring-border-focus forced-colors:focus-visible:outline-2';

export function ErrorArtwork({
  kind,
  animation,
  labels,
}: {
  kind: ErrorPageKind;
  animation: 'auto' | 'static';
  labels: ErrorPageArtworkLabels;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<ReturnType<typeof createErrorArtwork>>(null);
  const [ready, setReady] = useState(false);
  const { resolvedColorScheme } = useVeliColorScheme();

  useEffect(() => {
    let cancelled = false;
    let instance: ReturnType<typeof createErrorArtwork> = null;
    void loaders[kind]()
      .then(({ default: data }: { default: BakedArtwork }) => {
        if (cancelled || !canvas.current) return;
        instance = createErrorArtwork(canvas.current, kind, data, animation === 'static');
        engine.current = instance;
        setReady(instance !== null);
      })
      .catch(() => {
        // Text and recovery actions remain usable if an artwork chunk cannot load.
      });
    return () => {
      cancelled = true;
      instance?.dispose();
      engine.current = null;
    };
  }, [kind, animation]);

  useEffect(() => {
    engine.current?.refreshPalette();
  }, [resolvedColorScheme]);

  const interactive = ready && animation === 'auto';
  return (
    <ErrorArtworkFrame kind={kind} ready={ready}>
      <canvas
        ref={canvas}
        width={936}
        height={380}
        aria-hidden="true"
        className="pointer-events-none block size-full"
      />
      {interactive && (
        <button
          type="button"
          aria-label={labels.changeStyle}
          className={`absolute inset-0 w-full cursor-pointer rounded-xl ${focusClass}`}
          onClick={(event) =>
            engine.current?.next(
              event.detail > 0 ? engine.current.position(event.clientX, event.clientY) : undefined,
            )
          }
          onPointerMove={(event) =>
            engine.current?.point(engine.current.position(event.clientX, event.clientY) ?? null)
          }
          onPointerLeave={() => engine.current?.point(null)}
          onBlur={() => engine.current?.point(null)}
        />
      )}
    </ErrorArtworkFrame>
  );
}
