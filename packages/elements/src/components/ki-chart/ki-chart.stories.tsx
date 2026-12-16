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

export const Playground = {
  render: ({ example }) => {
    const ranked = example === 'bar-list';
    const chart = h('ki-chart', {
      type: chartExampleType(example),
      heading: ranked ? 'Most used agent tasks' : 'Agent activity',
      description: ranked
        ? 'Documentation search leads with 12,840 uses.'
        : 'Platform activity grew through Thursday.',
      ...(Object.hasOwn(advancedCharts, example)
        ? advancedCharts[example as keyof typeof advancedCharts]
        : chartExamples[example]),
    });
    return ranked
      ? h(
          'div',
          null,
          chart,
          h('h3', { id: 'examples' }, 'Link a ranked row'),
          h(
            'p',
            null,
            'Set ',
            h('code', null, "hrefField = { field: 'url' }"),
            ' and give the row a URL in that field.',
          ),
        )
      : chart;
  },
} satisfies StoryObj<Args>;
