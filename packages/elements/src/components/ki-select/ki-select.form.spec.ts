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

it.each(selectValueCases)('$name', ({ start, initialValue, expected, steps }) => {
  let choices = start;
  let authored = initialValue;
  let controlled = initialValue;
  let state: SelectState<string> = selectRequest(controlled);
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
  check(expected);
  for (const step of steps) {
    const op = step.operation;
    choices = updateChoices(choices, op);
    switch (op.kind) {
      case 'attribute':
        authored = op.value;
        break;
      case 'release':
        authored = undefined;
        break;
    }
    if (op.kind === 'request' || op.kind === 'attribute' || op.kind === 'release') {
      controlled = op.kind === 'release' ? undefined : op.value;
      state = selectRequest(controlled, state);
    } else if (op.kind === 'replace' && op.request !== undefined) {
      controlled = op.request;
      state = selectRequest(controlled, state);
    } else if (op.kind === 'choose') {
      controlled = undefined;
      state = { identity: op.id };
    } else if (op.kind === 'reset') {
      controlled = authored;
      const resetValue = authored ?? (roster().some(({ value }) => value === '') ? '' : undefined);
      state = selectRequest(resetValue);
    }
    check(step.expected);
  }
});
