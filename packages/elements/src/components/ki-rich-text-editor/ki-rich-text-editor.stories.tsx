import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import type { JSX } from '../../components';
import { formatted } from './gallery';

const meta = {
  title: 'Elements/ki-rich-text-editor',
  component: 'ki-rich-text-editor',
  parameters: { layout: 'padded' },
  args: { label: 'Release notes', placeholder: 'Write the release notes…' },
  render: (args) => <ki-rich-text-editor {...args} />,
} satisfies Meta<JSX.KiRichTextEditor>;

export default meta;
type Story = StoryObj<JSX.KiRichTextEditor>;

export const Empty: Story = {};
export const FormattedDraft: Story = { args: { value: formatted } };
export const Markdown: Story = {
  args: { format: 'markdown', value: '## Release\n\n- Review the **changes**.' },
};
export const Readonly: Story = { args: { readonly: true, value: formatted } };
export const Disabled: Story = { args: { disabled: true, value: formatted } };
export const Required: Story = {
  args: { required: true, maxlength: 120, helpText: 'Use up to 120 characters.' },
  render: (args) => (
    <form
      onSubmit={(event) => {
        event.preventDefault();
      }}
    >
      <ki-rich-text-editor {...args} name="notes" />
      <ki-button type="submit">Save draft</ki-button>
    </form>
  ),
};
