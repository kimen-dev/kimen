import { describe, expect, it } from 'vitest';
import { renderUiSpec, type UiSpecNode } from '../src/index.js';

const board: UiSpecNode = {
  component: 'ki-board',
  props: { label: 'Sprint' },
  action: 'select',
  slots: {
    '': [
      {
        component: 'ki-board-column',
        props: { 'column-id': 'todo', label: 'To do', 'wip-limit': 2 },
        slots: {
          '': [{ component: 'ki-board-card', props: { 'card-id': 'plan', heading: 'Plan' } }],
        },
      },
    ],
  },
};

const calendar: UiSpecNode = {
  component: 'ki-calendar',
  props: { view: 'week', date: '2026-11-18' },
  action: 'select',
  slots: {
    '': [
      {
        component: 'ki-calendar-event',
        props: { 'event-id': 'review', heading: 'Review', start: '2026-11-18T14:30' },
      },
    ],
  },
};

const lightbox: UiSpecNode = {
  component: 'ki-lightbox',
  props: { open: true },
  action: 'select',
  slots: {
    '': [
      {
        component: 'ki-lightbox-item',
        props: { src: '/images/coast.webp', alt: 'Coast', caption: 'View from the ridge' },
      },
    ],
  },
};

describe('rich data catalog', () => {
  it.each([
    [board, 'ki-board-card', 'heading', 'Plan'],
    [calendar, 'ki-calendar-event', 'event-id', 'review'],
    [lightbox, 'ki-lightbox-item', 'alt', 'Coast'],
  ])('renders guarded rich data and declarative children', (root, child, prop, value) => {
    const surface = document.createElement('main');
    const result = renderUiSpec({ version: 1, actions: ['select'], root }, { surface });
    expect(result.ok).toBe(true);
    expect(surface.querySelector(child)?.getAttribute(prop)).toBe(value);
  });

  it('scopes both the viewer and the declared item references on an image invoker', () => {
    const surface = document.createElement('main');
    const root: UiSpecNode = {
      component: 'ki-stack',
      slots: {
        '': [
          {
            component: 'ki-image',
            props: {
              src: '/images/coast-thumb.webp',
              alt: 'Coast',
              lightbox: 'gallery',
              'lightbox-item': 'coast',
            },
          },
          {
            component: 'ki-lightbox',
            id: 'gallery',
            slots: {
              '': [
                {
                  component: 'ki-lightbox-item',
                  id: 'coast',
                  props: { src: '/images/coast.webp', alt: 'Coast' },
                },
              ],
            },
          },
        ],
      },
    };
    expect(renderUiSpec({ version: 1, root }, { surface }).ok).toBe(true);
    const thumbnail = surface.querySelector('ki-image');
    const viewer = surface.querySelector('ki-lightbox');
    const item = viewer?.querySelector('ki-lightbox-item');
    expect(viewer?.id).toBeTruthy();
    expect(item?.id).toBeTruthy();
    expect(thumbnail?.getAttribute('lightbox')).toBe(viewer?.id);
    expect(thumbnail?.getAttribute('lightbox-item')).toBe(item?.id);
  });

  it.each([
    [{ ...board, props: {} }, 'missing-required-prop'],
    [{ ...calendar, props: { view: 'year' } }, 'invalid-prop-type'],
    [
      {
        ...lightbox,
        slots: {
          '': [
            { component: 'ki-lightbox-item', props: { src: 'file:///coast.webp', alt: 'Coast' } },
          ],
        },
      },
      'url-scheme',
    ],
  ])('rejects invalid rich data without attaching content', (root, rule) => {
    const surface = document.createElement('main');
    const result = renderUiSpec({ version: 1, actions: ['select'], root }, { surface });
    expect(result.ok).toBe(false);
    expect(result.diagnostics.map(({ rule }) => rule)).toContain(rule);
    expect(surface.childNodes).toHaveLength(0);
  });
});
