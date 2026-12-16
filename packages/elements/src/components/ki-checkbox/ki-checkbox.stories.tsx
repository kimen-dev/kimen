import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';

interface KiCheckboxStoryArgs {
  checked: boolean;
  disabled: boolean;
  indeterminate: boolean;
  name: string;
  required: boolean;
  value: string;
}

const meta = {
  title: 'Elements/ki-checkbox',
  component: 'ki-checkbox',
  parameters: {
    layout: 'centered',
    slots: {
      default: 'Email notifications',
    },
  },
  args: {
    checked: false,
    indeterminate: false,
    disabled: false,
    required: false,
    name: 'notifications',
    value: 'email',
  },
} satisfies Meta<KiCheckboxStoryArgs>;

export default meta;
type Story = StoryObj<KiCheckboxStoryArgs>;

/** Interactive playground: every prop exposed as a control. */
export const Playground: Story = {};

/** Binary and mixed selection presentations side by side. */
export const States: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
      {h('ki-checkbox', args, 'Unchecked')}
      {h('ki-checkbox', { ...args, checked: true }, 'Checked')}
      {h('ki-checkbox', { ...args, indeterminate: true }, 'Indeterminate')}
    </div>
  ),
};

/** Required checkboxes participate in native constraint validation. */
export const Required: Story = {
  args: { required: true, name: 'terms', value: 'accepted' },
  parameters: { slots: { default: 'Accept the terms' } },
};

/** Disabled checkboxes are unavailable and skipped by keyboard navigation. */
export const Disabled: Story = {
  args: { disabled: true },
  parameters: { slots: { default: 'Unavailable option' } },
};

function syncSelection(event: Event): void {
  const group = event.currentTarget as HTMLElement;
  const [parent, ...children] = group.querySelectorAll('ki-checkbox');
  if (!parent) return;

  if (event.target === parent) {
    children.forEach((child) => {
      child.checked = parent.checked;
    });
    return;
  }

  const checked = children.filter((child) => child.checked).length;
  parent.checked = checked === children.length;
  parent.indeterminate = checked > 0 && !parent.checked;
}

/** Parent and children synchronize checked and mixed states on every change. */
export const SelectAll = {
  render: () => {
    const children = [
      { label: 'Product updates', checked: true },
      { label: 'Security alerts', checked: true },
      { label: 'Research invitations', checked: false },
    ];

    return h(
      'div',
      { style: { display: 'grid', gap: 'var(--ki-layout-spacing-xl)' }, onChange: syncSelection },
      h('ki-checkbox', { indeterminate: true }, 'Select all notifications'),
      ...children.map((child) => h('ki-checkbox', { checked: child.checked }, child.label)),
    );
  },
} satisfies Story;
