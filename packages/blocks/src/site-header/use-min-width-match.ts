import { useCallback, useSyncExternalStore } from 'react';

/** Header `actions` and `barActions` move into the bar at this width (`sm`) and out of the mobile menu. */
export const ACTIONS_IN_BAR_QUERY = '(min-width: 640px)';
export const DESKTOP_NAV_QUERY = '(min-width: 1121px)';

/** Subscribes to a media query and returns whether it currently matches. Pass null to skip. */
export function useMinWidthMatch(query: string | null, serverMatches = false) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (query === null) return () => {};
      const mq = window.matchMedia(query);
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => query !== null && window.matchMedia(query).matches,
    () => serverMatches,
  );
}
