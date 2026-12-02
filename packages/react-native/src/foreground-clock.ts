import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

const maxTimeout = 2_147_483_647;

/** Refreshes at the next formatting boundary while the app is active. */
export function useForegroundClock(
  enabled: boolean,
  nextDelay: (now: number) => number | undefined,
): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    function refresh(): void {
      const current = Date.now();
      setNow(current);
      const delay = nextDelay(current);
      if (delay !== undefined) timer = setTimeout(refresh, Math.min(delay, maxTimeout));
    }
    const subscription = AppState.addEventListener('change', (state) => {
      clearTimeout(timer);
      if (state === 'active') refresh();
    });
    if (AppState.currentState === 'active' || AppState.currentState === null) refresh();
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [enabled, nextDelay]);
  return now;
}
