import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import type { KiJsonViewer } from './ki-json-viewer';

type Args = Pick<KiJsonViewer, 'copyable' | 'expand' | 'json' | 'label'>;

export default {
  title: 'Elements/ki-json-viewer',
  component: 'ki-json-viewer',
} satisfies Meta<Args>;

export const Expanded: StoryObj<Args> = {
  args: {
    label: 'Tool result',
    expand: 2,
    json: '{"tool":"search","input":{"query":"form"},"count":3,"partial":false,"error":null}',
  },
  render: (args) => h('ki-json-viewer', args),
};
export const Folded: StoryObj<Args> = {
  args: { label: 'Folded response', expand: 0, json: '[1,2,3]' },
  render: (args) => h('ki-json-viewer', args),
};
export const Invalid: StoryObj<Args> = {
  args: { label: 'Invalid input', json: '{' },
  render: (args) => h('ki-json-viewer', args),
};
export const Large: StoryObj<Args> = {
  args: {
    label: 'Paged array',
    copyable: false,
    json: '[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25]',
  },
  render: (args) => h('ki-json-viewer', args),
};
