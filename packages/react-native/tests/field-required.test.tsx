import { expect, it } from '@jest/globals';
import { KiInput } from '@kimen/react-native/ki-input';
import { KiRadioGroup } from '@kimen/react-native/ki-radio-group';
import { KiTextarea } from '@kimen/react-native/ki-textarea';
import { tokens as input } from '@kimen/react-native/theme/onmars/ki-input';
import { tokens as radioGroup } from '@kimen/react-native/theme/onmars/ki-radio-group';
import { tokens as textarea } from '@kimen/react-native/theme/onmars/ki-textarea';
import { fields, renderFields } from './fields-support.js';
import { first, hosts } from './support.js';

it.each([
  ['input', KiInput, input],
  ['textarea', KiTextarea, textarea],
  ['radio group', KiRadioGroup, radioGroup],
] as const)(
  'announces the authored required instruction when only required changes on %s',
  async (kind, Field, group) => {
    const announcement = () => {
      const node = first(
        [...hosts('TextInput'), ...hosts('View')].filter((host) =>
          String(host.props.accessibilityLabel).startsWith('Destino'),
        ),
      );
      return { name: node.props.accessibilityLabel, hint: node.props.accessibilityHint };
    };
    const options = { label: 'Destino', labelHint: '(obligatorio)', helpText: 'Elige un destino' };
    const view = await renderFields(<Field {...options} />, [group]);
    expect(announcement().name).toBe(kind === 'radio group' ? 'Destino (obligatorio)' : 'Destino');
    await view.rerender(fields(<Field {...options} required />, [group]));
    expect(announcement()).toEqual({ name: 'Destino (obligatorio)', hint: 'Elige un destino' });
    await view.rerender(fields(<Field label="Destino" required />, [group]));
    expect(announcement().name).toBe('Destino (required)');
  },
);
