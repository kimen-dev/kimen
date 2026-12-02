import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { KiInput } from '@kimen/react-native/ki-input';
import { KiTextarea } from '@kimen/react-native/ki-textarea';
import { tokens as input } from '@kimen/react-native/theme/onmars/ki-input';
import { tokens as textarea } from '@kimen/react-native/theme/onmars/ki-textarea';
import { fields, renderFields } from './fields-support.js';

const editors = [
  ['input', KiInput, input],
  ['textarea', KiTextarea, textarea],
] as const;
const host = () => screen.getByLabelText('Destination');

it.each(editors)('keeps the %s commit when the value prop is omitted', async (_, Field, group) => {
  const change = jest.fn();
  await renderFields(<Field label="Destination" onChange={change} />, [group]);
  await fireEvent.changeText(host(), 'Oslo');
  await fireEvent(host(), 'blur');
  expect({ value: host().props.value, changes: change.mock.calls }).toEqual({
    value: 'Oslo',
    changes: [[{ value: 'Oslo' }]],
  });
});

it.each(editors)(
  'silently replaces the mounted %s draft when the host takes control with an empty value',
  async (_, Field, group) => {
    const change = jest.fn();
    const live = jest.fn();
    const render = (value?: string) =>
      fields(
        <Field
          label="Destination"
          {...(value === undefined ? {} : { value })}
          onChange={change}
          onInput={live}
        />,
        [group],
      );
    const view = await renderFields(
      <Field label="Destination" onChange={change} onInput={live} />,
      [group],
    );
    await fireEvent(host(), 'focus');
    await fireEvent.changeText(host(), 'Oslo');
    await view.rerender(render(''));
    await fireEvent(host(), 'blur');
    expect({
      value: host().props.value,
      changes: change.mock.calls,
      inputs: live.mock.calls,
    }).toEqual({ value: '', changes: [], inputs: [[{ value: 'Oslo' }]] });
    await view.rerender(render('Bergen'));
    expect(host()).toHaveProp('value', 'Bergen');
    expect(change).not.toHaveBeenCalled();
  },
);

it.each(editors)(
  'reports repeated %s commits when the controlled host declines them',
  async (_, Field, group) => {
    const change = jest.fn();
    await renderFields(<Field label="Destination" value="Oslo" onChange={change} />, [group]);
    for (let attempt = 0; attempt < 2; attempt += 1) {
      await fireEvent(host(), 'focus');
      await fireEvent.changeText(host(), 'Bergen');
      await fireEvent(host(), 'blur');
      expect(host()).toHaveProp('value', 'Oslo');
    }
    expect(change.mock.calls).toEqual([[{ value: 'Bergen' }], [{ value: 'Bergen' }]]);
  },
);
