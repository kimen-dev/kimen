// @spec:034-framework-wrappers
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { KiAlert } from '../src/ki-alert';
import { KiAvatar } from '../src/ki-avatar';
import { KiCard } from '../src/ki-card';
import { KiEmptyState } from '../src/ki-empty-state';

describe('React wrapper server rendering', () => {
  it('renders host markup and HTML attributes while deferring element props to the browser', () => {
    const onKiDismiss = vi.fn();
    const markup = renderToString(
      createElement(KiAlert, { id: 'notice', tone: 'danger', onKiDismiss }, 'Saved'),
    );

    expect(KiAlert.displayName).toBe('ki-alert');
    expect(markup).toBe('<ki-alert id="notice">Saved</ki-alert>');
    expect(onKiDismiss).not.toHaveBeenCalled();
  });

  it('S13 serializes host classes and only supported presentation props', () => {
    const markup = renderToString(
      createElement(
        'main',
        null,
        createElement(
          KiCard,
          {
            className: 'tile current',
            id: 'report',
            variant: 'outlined',
            interactive: true,
            href: '/after-registration',
            onKiActivate: vi.fn(),
          },
          createElement('a', { slot: 'header', href: '/report' }, 'Report'),
        ),
        createElement(KiAvatar, { size: 'xl', initials: 'RB' }),
        createElement(KiEmptyState, {
          className: 'empty',
          heading: 'No reports',
          size: 'sm',
          surface: 'card',
          announce: true,
        }),
        createElement(KiCard, { ...{ class: 'legacy' } }),
      ),
    );

    expect(markup).toBe(
      '<main><ki-card id="report" class="tile current" variant="outlined">' +
        '<a slot="header" href="/report">Report</a></ki-card><ki-avatar size="xl"></ki-avatar>' +
        '<ki-empty-state class="empty" size="sm" surface="card"></ki-empty-state>' +
        '<ki-card class="legacy"></ki-card></main>',
    );
  });

  it('S13 serializes the same class tokens the wrapper owns after mounting', () => {
    const markup = renderToString(createElement(KiCard, { className: 'tile\u00A0selected' }));
    expect(markup).toBe('<ki-card class="tile selected"></ki-card>');
  });
});
