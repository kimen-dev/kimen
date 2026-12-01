import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import type { KiMeter } from './ki-meter';

type Args = Pick<
  KiMeter,
  'label' | 'value' | 'min' | 'max' | 'variant' | 'bands' | 'tone' | 'unit'
> &
  Pick<Partial<KiMeter>, 'target' | 'status'>;

export default {
  title: 'Elements/ki-meter',
  component: 'ki-meter',
  args: {
    label: 'API quota',
    variant: 'bar',
    value: 92,
    min: 0,
    max: 100,
    unit: '%',
    tone: 'warning',
    status: 'Near the monthly limit',
  },
  argTypes: {
    variant: { control: 'select', options: ['bar', 'bullet', 'gauge'] },
    tone: { control: 'select', options: ['primary', 'success', 'warning', 'danger'] },
  },
} satisfies Meta<Args>;

export const Playground: StoryObj<Args> = { render: (args) => h('ki-meter', args) };
export const Bullet: StoryObj<Args> = {
  args: {
    variant: 'bullet',
    label: 'Response time',
    value: 380,
    max: 800,
    target: 450,
    bands: '450,600',
    unit: 'ms',
    tone: 'primary',
    status: '',
  },
  render: (args) => h('ki-meter', args),
};
export const Gauge: StoryObj<Args> = {
  args: {
    variant: 'gauge',
    label: 'Eval score',
    value: 88,
    target: 85,
    unit: '',
    tone: 'success',
    status: 'Above target',
  },
  render: (args) => h('ki-meter', args),
};
