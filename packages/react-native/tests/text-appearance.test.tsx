import { expect, it } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { KiInput } from '@kimen/react-native/ki-input';
import { KiTextarea } from '@kimen/react-native/ki-textarea';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialInput } from '@kimen/react-native/theme/material3/ki-input';
import { tokens as materialTextarea } from '@kimen/react-native/theme/material3/ki-textarea';
import { selectNativeTheme as onmars } from '@kimen/react-native/theme/onmars';
import { tokens as onmarsInput } from '@kimen/react-native/theme/onmars/ki-input';
import { tokens as onmarsTextarea } from '@kimen/react-native/theme/onmars/ki-textarea';
import { fields, renderFields } from './fields-support.js';
import { first, hosts, styles } from './support.js';

const editors = [
  ['input', KiInput, onmarsInput, materialInput],
  ['textarea', KiTextarea, onmarsTextarea, materialTextarea],
] as const;
const shell = () =>
  styles(first(hosts('View').filter((node) => styles(node).borderRadius !== undefined)));

it.each(editors)(
  'draws all appearance edges, corners and focus/error rings on %s in each theme and scheme',
  async (_, Field, onmarsGroup, materialGroup) => {
    const view = await renderFields(<Field label="Code" />, [onmarsGroup]);
    for (const [theme, group, appearanceGroup] of [
      [onmars, onmarsGroup, onmarsInput],
      [material, materialGroup, materialInput],
    ] as const) {
      for (const scheme of ['light', 'dark'] as const) {
        const expected = appearanceGroup.select({ scheme });
        const component = group.select({ scheme });
        const options = { theme, scheme };
        const tag = group.component as 'ki-input' | 'ki-textarea';
        for (const appearance of ['default', 'outlined', 'filled'] as const) {
          const fixture = (error?: string) =>
            fields(
              <Field
                label="Code"
                size="lg"
                appearance={appearance}
                {...(error ? { customError: error } : {})}
              />,
              [group],
              options,
            );
          await view.rerender(fixture());
          const edges =
            appearance === 'outlined'
              ? Array(4).fill(expected['ki-input-appearance-border-width'])
              : appearance === 'filled'
                ? [
                    expected['ki-input-filled-border-block-start-width'],
                    expected['ki-input-filled-border-inline-width'],
                    expected['ki-input-filled-border-inline-width'],
                    expected['ki-input-filled-border-block-end-width'],
                  ]
                : [
                    component[`${tag}-border-block-start-width`],
                    component[`${tag}-border-inline-start-width`],
                    component[`${tag}-border-inline-end-width`],
                    component[`${tag}-border-block-end-width`],
                  ];
          expect([
            shell().borderTopWidth,
            shell().borderStartWidth,
            shell().borderEndWidth,
            shell().borderBottomWidth,
          ]).toEqual(edges);
          if (appearance === 'filled') {
            const radius = Number(expected['ki-input-lg-filled-radius']);
            const endRadius = radius * Number(expected['ki-input-filled-end-radius-scale']);
            expect(shell()).toMatchObject({
              borderRadius: radius,
              borderBottomStartRadius: endRadius,
              borderBottomEndRadius: endRadius,
            });
          }
          const field = screen.getByLabelText('Code');
          await fireEvent(field, 'focus');
          expect(shell().boxShadow).toEqual(component[`${tag}-focus-ring-shadow`]);
          if (appearance === 'filled' && theme === material) {
            expect(shell().borderBottomWidth).toBe(expected['ki-input-filled-focus-width']);
            expect(shell().borderBottomColor).toBe(component[`${tag}-focus-ring-color`]);
          }
          await view.rerender(fixture('Incorrect code'));
          expect(shell().boxShadow).toEqual(component[`${tag}-invalid-ring`]);
          await fireEvent(screen.getByLabelText('Code'), 'blur');
        }
      }
    }
  },
);
