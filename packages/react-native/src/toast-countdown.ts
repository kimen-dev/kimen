import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';

export function useAppForeground(): boolean {
  const [foreground, setForeground] = useState(
    AppState.currentState == null || AppState.currentState === 'active',
  );
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (value) => {
      setForeground(value === 'active');
    });
    return () => {
      subscription.remove();
    };
  }, []);
  return foreground;
}

export function useToastCountdown(
  duration: number | null,
  active: boolean,
  paused: boolean,
  tone: string,
  expire: () => void,
): void {
  // Changing visibility or timing starts a fresh session. A held toast keeps
  // its elapsed time while its interaction and app state flags change.
  const countdown = useMemo(() => ({ remaining: duration }), [active, duration, tone]);
  const onExpire = useEffectEvent(expire);
  useLayoutEffect(() => {
    if (!active || paused || countdown.remaining === null) return;
    const deadline = Date.now() + countdown.remaining;
    const timer = setTimeout(() => {
      onExpire();
    }, countdown.remaining);
    return () => {
      clearTimeout(timer);
      countdown.remaining = Math.max(0, deadline - Date.now());
    };
  }, [active, paused, countdown]);
}
