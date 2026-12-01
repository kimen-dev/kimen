import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import type { KiArtifact } from './ki-artifact';

type Args = Pick<KiArtifact, 'heading' | 'kind' | 'srcdoc' | 'version' | 'versions' | 'view'>;

export default {
  title: 'Elements/ki-artifact',
  component: 'ki-artifact',
} satisfies Meta<Args>;

export const Preview: StoryObj<Args> = {
  args: {
    heading: 'Launch week',
    kind: 'html',
    version: 3,
    versions: 3,
    srcdoc: '<h1>Launch week</h1>',
  },
  render: (args) =>
    h('ki-artifact', args, h('p', { slot: 'preview' }, 'Five new components, one a day.')),
};
export const Code: StoryObj<Args> = {
  args: { heading: 'Launch week', kind: 'html', view: 'code', srcdoc: '<h1>Launch week</h1>' },
  render: (args) => h('ki-artifact', args),
};
export const Empty: StoryObj<Args> = {
  args: { heading: 'Report' },
  render: (args) => h('ki-artifact', args),
};
