import '../../../icons/arrow-right.js';

import { h, type VNode } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import type { JSX } from '../../components';

const meta = {
  title: 'Elements/ki-link',
  component: 'ki-link',
  parameters: {
    layout: 'centered',
    slots: { default: 'Read the catalog contract' },
  },
  args: {
    href: '#catalog',
    variant: 'primary',
    underline: 'always',
    external: false,
  },
} satisfies Meta<JSX.KiLink>;

export default meta;

type Story = StoryObj<JSX.KiLink>;

const withCatalog = (content: VNode, ...extra: VNode[]) =>
  h(
    'div',
    null,
    content,
    h('p', { id: 'catalog' }, 'The catalog lists the available components.'),
    ...extra,
  );

export const Playground: Story = {
  render: (args) => withCatalog(h('ki-link', args, 'Read the catalog contract')),
};

export const RunningText: Story = {
  render: () =>
    withCatalog(
      h(
        'p',
        null,
        'Read the ',
        h('ki-link', { href: '#catalog' }, 'catalog contract'),
        ', or browse ',
        h(
          'ki-link',
          { href: 'https://github.com/kimen-dev/kimen', external: true },
          'the source on GitHub',
        ),
        '.',
      ),
    ),
};

export const Standalone: Story = {
  render: () =>
    withCatalog(
      h(
        'nav',
        { 'aria-label': 'Resources' },
        h('ki-link', { href: '#catalog', underline: 'hover' }, 'Documentation'),
        ' · ',
        h('ki-link', { href: '#changelog', variant: 'neutral', underline: 'hover' }, 'Changelog'),
      ),
      h('p', { id: 'changelog' }, 'The changelog records additions and fixes in each release.'),
    ),
};

export const TrailingIcon: Story = {
  render: (args) =>
    withCatalog(
      h(
        'ki-link',
        {
          ...args,
          style: {
            '--ki-link-font-weight': 'var(--ki-typography-weight-body-semibold)',
            '--ki-link-neutral-hover-fg': 'var(--ki-text-primary-high-em)',
          },
        },
        'Catalog contract',
        h('ki-icon', { slot: 'end', name: 'arrow-right' }),
      ),
    ),
  args: { variant: 'neutral', underline: 'hover' },
};
