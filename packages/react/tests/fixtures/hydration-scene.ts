import { createElement } from 'react';
import type { ComponentProps, ReactElement, Ref } from 'react';

import type { KiAvatar } from '../../src/ki-avatar';
import type { KiCard } from '../../src/ki-card';
import type { KiEmptyState } from '../../src/ki-empty-state';

const presentation = {
  initial: {
    card: { className: 'tile initial', variant: 'outlined' },
    avatar: { className: 'portrait large', size: 'xl' },
    empty: { className: 'results compact', size: 'sm', surface: 'card' },
  },
  updated: {
    card: { className: 'tile updated', variant: 'filled' },
    avatar: { className: 'portrait small', size: 'sm' },
    empty: { className: 'results embedded', size: 'md', surface: 'none' },
  },
  removed: { card: {}, avatar: {}, empty: {} },
} as const;

export function hydrationScene(
  wrappers: { KiCard: typeof KiCard; KiAvatar: typeof KiAvatar; KiEmptyState: typeof KiEmptyState },
  phase: keyof typeof presentation,
  {
    ref,
    onActivate,
    warnOnMismatch = false,
  }: {
    ref?: Ref<HTMLElement>;
    onActivate?: ComponentProps<typeof KiCard>['onKiActivate'];
    warnOnMismatch?: boolean;
  } = {},
): ReactElement {
  const { card, avatar, empty } = presentation[phase];
  const checkWarnings = warnOnMismatch ? { suppressHydrationWarning: false } : {};
  return createElement(
    'main',
    { ref },
    createElement(
      wrappers.KiCard,
      { ...card, ...checkWarnings, ...(onActivate ? { onKiActivate: onActivate } : {}) },
      'Quarterly report',
    ),
    createElement(wrappers.KiAvatar, { ...avatar, ...checkWarnings, initials: 'QR' }),
    createElement(
      wrappers.KiEmptyState,
      { ...empty, ...checkWarnings, heading: 'No reports found' },
      'Try a different search.',
    ),
  );
}
