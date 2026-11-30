import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import type { KiFileTree } from './ki-file-tree';

type Args = Pick<KiFileTree, 'filesJson' | 'preview' | 'selected'>;

export default {
  title: 'Elements/ki-file-tree',
  component: 'ki-file-tree',
} satisfies Meta<Args>;

export const Preview: StoryObj<Args> = {
  args: {
    selected: 'src/main.ts',
    preview: true,
    filesJson:
      '[{"path":"src/main.ts","status":"modified","content":"const limit = 8;","highlight":"1"},{"path":"src/chart.ts","status":"added"},{"path":"README.md","status":"deleted"}]',
  },
  render: (args) => h('ki-file-tree', args),
};
export const Collapsed: StoryObj<Args> = {
  args: { filesJson: '[{"path":"src/main.ts"},{"path":"package.json"}]' },
  render: (args) => h('ki-file-tree', args),
};
export const Empty: StoryObj<Args> = {
  args: { filesJson: '[]' },
  render: (args) => h('ki-file-tree', args),
};
