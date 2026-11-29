import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import type { KiStack } from './ki-stack';

type Args = Pick<KiStack, 'direction' | 'gap' | 'justify' | 'align' | 'wrap'>;

const meta = {
  title: 'Elements/ki-stack',
  component: 'ki-stack',
  args: { direction: 'column', gap: 'md', justify: 'start', align: 'stretch', wrap: false },
} satisfies Meta<Args>;

export default meta;

const outline = 'var(--ki-outline-hairline-width) dashed var(--ki-outline-strong)';

export const Playground: StoryObj<Args> = {
  render: (args) => (
    <ki-stack {...args} style={{ outline }}>
      <ki-input label="Name" name="name" />
      <ki-input label="Email" name="email" type="email" />
    </ki-stack>
  ),
};

export const FormFields: StoryObj<Args> = {
  ...Playground,
  args: { gap: 'lg' },
};

export const Toolbar: StoryObj<Args> = {
  args: { direction: 'row', gap: 'sm', align: 'center' },
  render: (args) => (
    <ki-stack {...args} style={{ outline }}>
      <strong data-grow="">Order summary</strong>
      <ki-button type="button" variant="secondary">
        Cancel
      </ki-button>
      <ki-button type="button" variant="primary">
        Save
      </ki-button>
    </ki-stack>
  ),
};

export const WrappingRow: StoryObj<Args> = {
  args: { direction: 'row', gap: 'sm', wrap: true },
  render: (args) => (
    <ki-stack {...args} style={{ outline, maxInlineSize: 'var(--ki-layout-spacing-26xl)' }}>
      <ki-button type="button" variant="secondary">
        Standard
      </ki-button>
      <ki-button type="button" variant="secondary">
        Express
      </ki-button>
      <ki-button type="button" variant="secondary">
        Pickup
      </ki-button>
    </ki-stack>
  ),
};

export const SpaceBetween: StoryObj<Args> = {
  args: { direction: 'row', gap: 'sm', align: 'center', justify: 'between' },
  render: (args) => (
    <ki-stack {...args} style={{ outline }}>
      <span>Subtotal</span>
      <strong>€42</strong>
    </ki-stack>
  ),
};
