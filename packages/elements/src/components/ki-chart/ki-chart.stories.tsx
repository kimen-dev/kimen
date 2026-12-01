import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import { advancedCharts, chartExamples, chartExampleType } from './chart-example';

interface Args {
  example: keyof typeof chartExamples;
}

export default {
  title: 'Elements/ki-chart',
  component: 'ki-chart',
  args: { example: 'bar' },
  argTypes: { example: { control: 'select', options: Object.keys(chartExamples) } },
} satisfies Meta<Args>;

export const Playground: StoryObj<Args> = {
  render: ({ example }) =>
    h('ki-chart', {
      type: chartExampleType(example),
      heading: 'Agent activity',
      description: 'Platform activity grew through Thursday.',
      ...(Object.hasOwn(advancedCharts, example)
        ? advancedCharts[example as keyof typeof advancedCharts]
        : chartExamples[example]),
    }),
};
