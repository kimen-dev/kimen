import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import type { KiDiff } from './ki-diff';

type Args = Pick<KiDiff, 'actions' | 'filename' | 'layout' | 'new' | 'old' | 'patch'>;

export default {
  title: 'Elements/ki-diff',
  component: 'ki-diff',
} satisfies Meta<Args>;

export const Unified: StoryObj<Args> = {
  args: {
    filename: 'palette.ts',
    old: 'const limit = 10;',
    'new': 'const limit = 8;',
    actions: true,
  },
  render: (args) => h('ki-diff', args),
};
export const Split: StoryObj<Args> = {
  args: {
    layout: 'split',
    filename: 'palette.ts',
    old: 'const limit = 10;',
    'new': 'const limit = 8;',
  },
  render: (args) => h('ki-diff', args),
};
export const Context: StoryObj<Args> = {
  args: {
    old: 'old\n0\n1\n2\n3\n4\n5\n6\n7\n8\nend',
    'new': 'new\n0\n1\n2\n3\n4\n5\n6\n7\n8\nend',
  },
  render: (args) => h('ki-diff', args),
};
export const Empty: StoryObj<Args> = {
  args: {},
  render: (args) => h('ki-diff', args),
};
export const InvalidPatch: StoryObj<Args> = {
  args: { patch: 'invalid' },
  render: (args) => h('ki-diff', args),
};
