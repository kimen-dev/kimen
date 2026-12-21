import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import { clampValue, normalizeMax } from './ki-progress.math';
import type { JSX } from '../../components';

const meta = {
  title: 'Elements/ki-progress',
  component: 'ki-progress',
  parameters: {
    layout: 'centered',
  },
  args: {
    value: 40,
    max: 100,
    indeterminate: false,
    shape: 'linear',
    label: 'Uploading report.pdf',
  },
} satisfies Meta<JSX.KiProgress>;

export default meta;
type Story = StoryObj<JSX.KiProgress>;

// Explicit demo widths: spacing tokens are not layout frame sizes, and the
// centered layout otherwise collapses the width-less linear track to zero.
const stackStyle = {
  display: 'grid',
  gap: 'var(--ki-space-3xl)',
  inlineSize: '16rem',
};

function labeledProgress(args: JSX.KiProgress) {
  const max = normalizeMax(args.max);
  const value = clampValue(args.value, max);
  return (
    <div style={{ display: 'grid', gap: 'var(--ki-space-xs)' }}>
      <span>
        {args.label}
        {!args.indeterminate && ` (${String(value)} of ${String(max)})`}
      </span>
      <ki-progress {...args} />
    </div>
  );
}

export const Playground: Story = {
  parameters: { layout: 'padded' },
  render: (args) => (
    <div style={{ maxInlineSize: '20rem', marginInline: 'auto' }}>{labeledProgress(args)}</div>
  ),
};

export const ShapeModeMatrix: Story = {
  render: (args) => (
    <div style={stackStyle}>
      {(['linear', 'circular'] as const).map((shape) =>
        ([false, true] as const).map((indeterminate) =>
          labeledProgress({
            ...args,
            shape,
            indeterminate,
            label: `${shape} ${indeterminate ? 'loading' : 'uploading'}`,
          }),
        ),
      )}
    </div>
  ),
};

/** Determinate circular boundaries: 0% and 100% render without arc artifacts. */
export const CircularBoundaries: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 'var(--ki-space-3xl)', alignItems: 'center' }}>
      {labeledProgress({ ...args, shape: 'circular', value: 0, label: 'Not started' })}
      {labeledProgress({ ...args, shape: 'circular', value: 100, label: 'Complete' })}
    </div>
  ),
};

/** Logical-properties-only layout: the determinate fill tracks `dir="rtl"`. */
export const RTL: Story = {
  render: (args) => (
    <div dir="rtl" style={{ inlineSize: '16rem' }}>
      {labeledProgress(args)}
    </div>
  ),
};

export const MalformedValues: Story = {
  render: (args) => (
    <div style={stackStyle}>
      {(
        [
          ['-10', '100'],
          ['abc', '100'],
          ['40', '0'],
          ['40', '-5'],
          ['40', 'abc'],
        ] as const
      ).map(([value, max]) =>
        labeledProgress({
          ...args,
          value: Number(value),
          max: Number(max),
          label: `value ${value} max ${max}`,
        }),
      )}
    </div>
  ),
};
