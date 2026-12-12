'use client';
import { createContext, useContext, useSyncExternalStore } from 'react';
// Keep the inclusive boundary aligned with the layout's [@media(width<=600px)] variants.
const query = '(max-width: 600px)';
const subscribe = (notify: () => void) => {
  const media = window.matchMedia(query);
  media.addEventListener('change', notify);
  return () => media.removeEventListener('change', notify);
};
/** Server and hydration value, set by FilterBarRoot's `initialMobile`. */
export const InitialMobileContext = createContext(false);
/** Hydration-safe shared breakpoint for the toolbar and its overlay surfaces. */
export function useFilterBarMobile() {
  const initialMobile = useContext(InitialMobileContext);
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => initialMobile,
  );
}
