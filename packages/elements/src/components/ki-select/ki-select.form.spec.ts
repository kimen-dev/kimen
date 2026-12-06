import { describe, expect, it } from 'vitest';
import {
  selectValueCases,
  updateChoices,
} from '../../../browser-tests/fixtures/select-value-cases';
import {
  optionValue,
  resolveSelection,
  type SelectOptionRecord,
  selectFormValue,
  selectValueMissing,
} from './ki-select.form';
import { reconcileSelection, selectRequest, type SelectState } from './ki-select.selection.js';

// @spec:005-ki-select
describe('ki-select form helpers', () => {
  it('S5 resolves selection and value helpers with native select parity', () => {
    const options: SelectOptionRecord[] = [
      { value: 'fr', label: 'France', disabled: false },
      { value: 'fr', label: 'France duplicate', disabled: false },
      { value: '', label: 'Empty', disabled: false },
    ];

    expect(resolveSelection(options, 'fr')).toBe(options[0]);
    expect(resolveSelection(options, 'missing')).toBeNull();
    expect(optionValue(null, ' France ')).toBe('France');
    expect(selectFormValue(null)).toBeNull();
    expect(selectFormValue(options[2] ?? null)).toBe('');
    expect(selectValueMissing(true, null)).toBe(true);
    expect(selectValueMissing(true, '')).toBe(true);
    expect(selectValueMissing(true, 'fr')).toBe(false);
  });
});

describe.each(['web', 'native'] as const)('Select value model on %s', (platform) => {
  const native = platform === 'native';
  it.each(selectValueCases.filter(({ webOnly }) => !native || webOnly === undefined))(
    '$name',
    ({ start, initialValue, expected, steps }) => {
      let choices = start;
      let authored = initialValue;
      let controlled = native ? initialValue : undefined;
      let state: SelectState<string> = selectRequest(initialValue);
      const roster = () =>
        choices.map(({ id, label, value }) => ({
          identity: id,
          label,
          value: optionValue(value, label),
          disabled: false,
        }));
      function check(outcome: typeof expected) {
        const result = reconcileSelection(roster(), state, controlled);
        state = result.state;
        const expectedState =
          outcome.selected !== null
            ? { identity: outcome.selected }
            : outcome.pending === undefined
              ? undefined
              : { pending: outcome.pending };
        expect(state).toEqual(expectedState);
        expect(selectFormValue(result.option)).toBe(outcome.formValue);
      }
      function request(value?: string) {
        if (native) {
          if (value === controlled) return;
          controlled = value;
        }
        state = selectRequest(value, state, roster());
      }
      check(expected);
      for (const step of steps) {
        const op = step.operation;
        choices = updateChoices(choices, op);
        switch (op.kind) {
          case 'attribute':
            if (authored !== op.value) request(op.value);
            authored = op.value;
            break;
          case 'release':
            request();
            authored = undefined;
            break;
          case 'request':
            request(op.value);
            break;
          case 'replace':
            if (op.request !== undefined) request(op.request);
            break;
          case 'choose':
            state = { identity: op.id };
            break;
          case 'reset':
            state = selectRequest(
              authored ?? (roster().some(({ value }) => value === '') ? '' : undefined),
            );
            break;
        }
        check(native ? (step.nativeExpected ?? step.expected) : step.expected);
      }
    },
  );
});
