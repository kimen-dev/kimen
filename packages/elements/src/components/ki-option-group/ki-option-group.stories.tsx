import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import type { JSX } from '../../components';

// ki-option-group never renders standalone: the owning ki-select paints its
// heading and options, so every story hosts the args-driven group inside a
// select and opens its listbox through the shadow trigger before capture.
const openListbox = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const select = canvasElement.querySelector('ki-select');
  if (!select) {
    return;
  }
  const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  for (let i = 0; i < 20 && !select.shadowRoot?.querySelector('[part="trigger"]'); i += 1) {
    await nextFrame();
  }
  select.shadowRoot?.querySelector<HTMLElement>('[part="trigger"]')?.click();
};

const meta = {
  title: 'Elements/ki-option-group',
  component: 'ki-option-group',
  parameters: {
    layout: 'centered',
  },
  args: { label: 'Part one' },
  render: (args) => (
    <ki-select label="Chapter" placeholder="Choose a chapter" name="chapter">
      <ki-option-group {...args}>
        <ki-option value="intro">Introduction</ki-option>
        <ki-option value="scope">Scope</ki-option>
      </ki-option-group>
      <ki-option-group label="Part two">
        <ki-option value="method">Method</ki-option>
      </ki-option-group>
    </ki-select>
  ),
  play: openListbox,
} satisfies Meta<JSX.KiOptionGroup>;

export default meta;
type Story = StoryObj<JSX.KiOptionGroup>;

export const Playground: Story = {};

export const EndContentSeparatorAndFooter: Story = {
  render: () => (
    <ki-select label="Model" placeholder="Choose a model" name="model">
      <ki-option value="a">
        Model A<span slot="end">connected</span>
      </ki-option>
      <ki-option value="b">
        Model B<span slot="end">draft</span>
      </ki-option>
      <ki-divider />
      <ki-option value="c">Model C</ki-option>
      <span slot="footer">Draft models are not billed.</span>
    </ki-select>
  ),
};
