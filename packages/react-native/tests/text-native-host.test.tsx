import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { KiInput } from '@kimen/react-native/ki-input';
import { KiTextarea } from '@kimen/react-native/ki-textarea';
import { tokens as input } from '@kimen/react-native/theme/onmars/ki-input';
import { tokens as textarea } from '@kimen/react-native/theme/onmars/ki-textarea';
import { fields, renderFields } from './fields-support.js';
import { styles } from './support.js';

jest.unmock('react-native/Libraries/Components/TextInput/TextInput');

const editors = [
  ['input', KiInput, input],
  ['textarea', KiTextarea, textarea],
] as const;

it.each(editors)(
  'forwards authoritative editability to the real %s host',
  async (_, Field, group) => {
    const options = { label: 'Destination', value: 'Oslo' };
    const host = () => screen.getByLabelText(options.label);
    const view = await renderFields(<Field {...options} disabled />, [group]);
    expect(host().type).toMatch(/^(RCT|Android).*(TextInput|TextField|TextView)/u);
    expect(host()).toHaveProp('editable', false);
    await view.rerender(fields(<Field {...options} readonly />, [group]));
    const readonlyEditor = screen.container.queryAll((node) =>
      /^(RCT|Android).*(TextInput|TextField|TextView)/u.test(node.type),
    );
    expect(readonlyEditor).toHaveLength(1);
    expect(readonlyEditor[0]).toHaveProp('editable', false);
    await view.rerender(fields(<Field {...options} />, [group]));
    expect(host()).toHaveProp('editable', true);
  },
);

it.each(editors)(
  'keeps the actual %s editor at least 44 dp on both axes',
  async (_, Field, group) => {
    await renderFields(<Field label="Destination" size="xs" />, [group]);
    const host = screen.getByLabelText('Destination');
    expect(host.type).toMatch(/^(RCT|Android).*(TextInput|TextField|TextView)/u);
    expect(Number(styles(host).minHeight)).toBeGreaterThanOrEqual(44);
    expect(Number(styles(host).minWidth)).toBeGreaterThanOrEqual(44);
  },
);
