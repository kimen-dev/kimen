import { expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { KiInput } from '@kimen/react-native/ki-input';
import { KiRadioGroup } from '@kimen/react-native/ki-radio-group';
import { KiTextarea } from '@kimen/react-native/ki-textarea';
import { tokens as input } from '@kimen/react-native/theme/onmars/ki-input';
import { tokens as radioGroup } from '@kimen/react-native/theme/onmars/ki-radio-group';
import { tokens as textarea } from '@kimen/react-native/theme/onmars/ki-textarea';
import { fields, renderFields } from './fields-support.js';

it.each([
  ['[003 S10] input', KiInput, input],
  ['[004 S10] textarea', KiTextarea, textarea],
  ['[007 S22] radio group', KiRadioGroup, radioGroup],
] as const)(
  '%s announces the fallback instruction only while required',
  async (_kind, Field, group) => {
    const options = { label: 'Destino', helpText: 'Elige un destino' };
    const view = await renderFields(<Field {...options} />, [group]);
    expect(screen.getByLabelText('Destino')).toHaveProp('accessibilityHint', options.helpText);
    await view.rerender(fields(<Field {...options} required />, [group]));
    expect(screen.getByLabelText('Destino (required)')).toHaveProp(
      'accessibilityHint',
      options.helpText,
    );
    await view.rerender(fields(<Field {...options} />, [group]));
    expect(screen.getByLabelText('Destino')).toHaveProp('accessibilityHint', options.helpText);
    expect(screen.queryByLabelText('Destino (required)')).toBeNull();
  },
);

it.each([
  ['input', KiInput, input],
  ['textarea', KiTextarea, textarea],
  ['radio group', KiRadioGroup, radioGroup],
] as const)(
  '[047 S1 S9] includes the authored qualifier in the %s name and keeps help as its hint',
  async (_kind, Field, group) => {
    const options = { label: 'Destino', helpText: 'Elige un destino' };
    const view = await renderFields(<Field {...options} labelHint="(opcional)" />, [group]);
    expect(screen.getByLabelText('Destino (opcional)')).toHaveProp(
      'accessibilityHint',
      options.helpText,
    );
    await view.rerender(fields(<Field {...options} labelHint="(obligatorio)" required />, [group]));
    expect(screen.getByLabelText('Destino (obligatorio)')).toHaveProp(
      'accessibilityHint',
      options.helpText,
    );
    await view.rerender(fields(<Field {...options} required />, [group]));
    expect(screen.getByLabelText('Destino (required)')).toBeOnTheScreen();
  },
);
