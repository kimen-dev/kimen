import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { KiInput } from '@kimen/react-native/ki-input';
import { KiTextarea } from '@kimen/react-native/ki-textarea';
import { tokens as input } from '@kimen/react-native/theme/onmars/ki-input';
import { tokens as textarea } from '@kimen/react-native/theme/onmars/ki-textarea';
import { fields, renderFields } from './fields-support.js';
import { hosts, state } from './support.js';

jest.mock('react-native/Libraries/Utilities/Platform', () =>
  jest.requireActual('react-native/Libraries/Utilities/Platform.android'),
);
jest.unmock('react-native/Libraries/Components/TextInput/TextInput');

function androidEnabledState() {
  let previous:
    | { host: ReturnType<typeof hosts>[number]; disabled?: boolean; editable: unknown }
    | undefined;
  let enabled = false;

  return () => {
    const [host] = hosts('AndroidTextInput');
    if (!host) {
      previous = undefined;
      enabled = false;
      return { hasEditor: false, enabled };
    }
    const disabled = state(host).disabled;
    const editable = host.props.editable;
    if (previous?.host !== host) {
      previous = undefined;
      enabled = true;
    }
    // Both Android setters write View.enabled. Fabric only sends changed props.
    if (disabled !== previous?.disabled) enabled = !disabled;
    if (editable !== previous?.editable) enabled = editable !== false;
    previous = { host, ...(disabled === undefined ? {} : { disabled }), editable };
    return { hasEditor: true, enabled };
  };
}

it.each([
  ['input', KiInput, input],
  ['textarea', KiTextarea, textarea],
] as const)(
  'keeps the mounted Android %s closed to edits across disabled and read-only transitions',
  async (_, Field, group) => {
    const snapshot = androidEnabledState();
    const field = (mode: 'editable' | 'disabled' | 'readonly') => (
      <Field
        label="Destination"
        value="Oslo"
        disabled={mode === 'disabled'}
        readonly={mode === 'readonly'}
      />
    );
    const view = await renderFields(field('editable'), [group]);
    expect(snapshot()).toEqual({ hasEditor: true, enabled: true });

    await view.rerender(fields(field('disabled'), [group]));
    const initiallyDisabled = snapshot();
    await view.rerender(fields(field('readonly'), [group]));
    const readOnlyText = screen.getByLabelText('Destination');
    const readOnly = {
      ...snapshot(),
      value: readOnlyText.props.accessibilityValue,
      selectable: readOnlyText.props.selectable,
      disabled: state(readOnlyText).disabled,
    };
    await view.rerender(fields(field('disabled'), [group]));
    const disabledAgain = snapshot();

    expect([initiallyDisabled, readOnly, disabledAgain]).toEqual([
      { hasEditor: true, enabled: false },
      {
        hasEditor: false,
        enabled: false,
        value: { text: 'Oslo' },
        selectable: true,
        disabled: false,
      },
      { hasEditor: true, enabled: false },
    ]);
  },
);

it('keeps the Android read-only password masked and excludes it from selection', async () => {
  await renderFields(<KiInput label="Password" value="secret" type="password" readonly />, [input]);
  expect(hosts('AndroidTextInput')).toHaveLength(0);
  expect(screen.queryByText('secret')).toBeNull();
  const password = screen.getByLabelText('Password');
  expect(password).toHaveProp('accessibilityValue', { text: '••••••' });
  expect(screen.getByText('••••••')).toHaveProp('selectable', false);
});
