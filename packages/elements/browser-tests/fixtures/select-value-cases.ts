export interface Choice {
  id: string;
  label: string;
  value?: string;
}

export type Operation =
  | { kind: 'request'; value: string }
  | { kind: 'attribute'; value: string }
  | { kind: 'release' }
  | { kind: 'insert'; option: Choice; before?: string }
  | { kind: 'edit'; id: string; label?: string; value?: string | null }
  | { kind: 'language'; id: string; lang: string; dir: 'ltr' | 'rtl' }
  | { kind: 'remove'; id: string }
  | { kind: 'replace'; options: readonly Choice[]; request?: string }
  | { kind: 'choose'; id: string }
  | { kind: 'reset' };

interface Expected {
  selected: string | null;
  formValue: string | null;
  pending?: string;
}

interface Step {
  operation: Operation;
  expected: Expected;
  nativeExpected?: Expected;
  commit?: string;
}

interface SelectCase {
  name: string;
  start: readonly Choice[];
  initialValue?: string;
  expected: Expected;
  steps: readonly Step[];
  // The native control has no HTML form reset callback.
  webOnly?: 'form reset';
}

const france = { id: 'fr', label: 'France', value: 'fr' };
const implicitFrance = { id: 'fr', label: 'France' };
const spain = { id: 'es', label: 'Spain', value: 'es' };
const all = { id: 'all', label: 'All', value: '' };
const loading = { id: 'fr', label: 'Loading' };
const empty = { selected: null, formValue: null };
const pending = (value: string): Expected => ({ ...empty, pending: value });
const selected = (id: string, formValue: string): Expected => ({ selected: id, formValue });

export const pendingReleaseCase: SelectCase = {
  name: 'S5 S25 S34 cancels a released pending value before its option arrives',
  start: [],
  initialValue: 'es',
  expected: pending('es'),
  steps: [
    { operation: { kind: 'release' }, expected: empty },
    { operation: { kind: 'insert', option: spain }, expected: empty },
    { operation: { kind: 'request', value: 'es' }, expected: selected('es', 'es') },
  ],
};

export function updateChoices(choices: readonly Choice[], op: Operation): readonly Choice[] {
  switch (op.kind) {
    case 'insert': {
      const index =
        op.before === undefined ? choices.length : choices.findIndex(({ id }) => id === op.before);
      return [...choices.slice(0, index), op.option, ...choices.slice(index)];
    }
    case 'edit':
      return choices.map((current) => {
        if (current.id !== op.id) return current;
        const edited = { ...current };
        if (op.label !== undefined) edited.label = op.label;
        if (op.value === null) delete edited.value;
        else if (op.value !== undefined) edited.value = op.value;
        return edited;
      });
    case 'remove':
      return choices.filter(({ id }) => id !== op.id);
    case 'replace':
      return op.options;
    default:
      return choices;
  }
}

export const selectValueCases: readonly SelectCase[] = [
  pendingReleaseCase,
  {
    name: 'S5 S25 resolves a write in the same update as a roster replacement',
    start: [france, spain],
    initialValue: 'fr',
    expected: selected('fr', 'fr'),
    steps: [
      {
        operation: {
          kind: 'replace',
          options: [{ id: 'new-es', value: 'es', label: 'España' }],
          request: 'es',
        },
        expected: selected('new-es', 'es'),
      },
    ],
  },
  {
    name: 'S24 S34 distinguishes omission and an explicit same-empty request',
    start: [all, france],
    expected: empty,
    steps: [{ operation: { kind: 'request', value: '' }, expected: selected('all', '') }],
  },
  {
    name: 'S34 selects an authored empty value before the first render',
    start: [all, france],
    initialValue: '',
    expected: selected('all', ''),
    steps: [],
  },
  {
    name: 'S1 S34 keeps the selected empty duplicate through equal property and attribute writes',
    start: [all, { id: 'everywhere', label: 'Everywhere', value: '' }],
    initialValue: '',
    expected: selected('all', ''),
    steps: [
      {
        operation: { kind: 'choose', id: 'everywhere' },
        expected: selected('everywhere', ''),
        commit: '',
      },
      { operation: { kind: 'request', value: '' }, expected: selected('everywhere', '') },
      { operation: { kind: 'attribute', value: '' }, expected: selected('everywhere', '') },
    ],
  },
  {
    name: 'S1 S25 retains a chosen duplicate when a matching host value is supplied',
    start: [france, { id: 'other', label: 'France by train', value: 'fr' }],
    expected: empty,
    steps: [
      {
        operation: { kind: 'choose', id: 'other' },
        expected: selected('other', 'fr'),
        commit: 'fr',
      },
      { operation: { kind: 'request', value: 'fr' }, expected: selected('other', 'fr') },
      { operation: { kind: 'attribute', value: 'fr' }, expected: selected('other', 'fr') },
      {
        operation: {
          kind: 'replace',
          options: [{ id: 'replacement', label: 'France by car', value: 'fr' }],
          request: 'fr',
        },
        expected: selected('replacement', 'fr'),
      },
    ],
  },
  {
    name: 'S34 keeps a property request for an empty option that arrives later',
    start: [],
    expected: empty,
    steps: [
      { operation: { kind: 'request', value: '' }, expected: pending('') },
      { operation: { kind: 'insert', option: france }, expected: pending('') },
      { operation: { kind: 'insert', option: all }, expected: selected('all', '') },
    ],
  },
  {
    name: 'S34 accepts an empty attribute after mounting with eager options',
    start: [all],
    expected: empty,
    steps: [{ operation: { kind: 'attribute', value: '' }, expected: selected('all', '') }],
  },
  {
    name: 'S34 accepts an empty attribute before the option arrives',
    start: [france],
    expected: empty,
    steps: [
      { operation: { kind: 'attribute', value: '' }, expected: pending('') },
      { operation: { kind: 'insert', option: all }, expected: selected('all', '') },
    ],
  },
  {
    name: 'S5 S34 honors a newer nonempty write over a pending empty value',
    start: [],
    initialValue: '',
    expected: pending(''),
    steps: [
      { operation: { kind: 'request', value: 'fr' }, expected: pending('fr') },
      { operation: { kind: 'insert', option: all }, expected: pending('fr') },
      { operation: { kind: 'insert', option: france }, expected: selected('fr', 'fr') },
    ],
  },
  {
    name: 'S5 S34 honors a newer empty write over a pending nonempty value',
    start: [],
    initialValue: 'fr',
    expected: pending('fr'),
    steps: [
      { operation: { kind: 'request', value: '' }, expected: pending('') },
      { operation: { kind: 'insert', option: france }, expected: pending('') },
      { operation: { kind: 'insert', option: all }, expected: selected('all', '') },
    ],
  },
  {
    name: 'S11 S25 resolves a pending nonempty request on insertion',
    start: [],
    initialValue: 'fr',
    expected: pending('fr'),
    steps: [
      { operation: { kind: 'insert', option: spain }, expected: pending('fr') },
      { operation: { kind: 'insert', option: france }, expected: selected('fr', 'fr') },
    ],
  },
  {
    name: 'S25 resolves a pending request when an explicit option value changes',
    start: [spain],
    initialValue: 'fr',
    expected: pending('fr'),
    steps: [{ operation: { kind: 'edit', id: 'es', value: 'fr' }, expected: selected('es', 'fr') }],
  },
  {
    name: 'S25 resolves a pending request when option text supplies the value',
    start: [loading],
    initialValue: 'France',
    expected: pending('France'),
    steps: [
      {
        operation: { kind: 'edit', id: 'fr', label: '  France  ' },
        expected: selected('fr', 'France'),
      },
    ],
  },
  {
    name: 'S25 resolves a pending request when an explicit value is removed',
    start: [france],
    initialValue: 'France',
    expected: pending('France'),
    steps: [
      { operation: { kind: 'edit', id: 'fr', value: null }, expected: selected('fr', 'France') },
    ],
  },
  {
    name: 'S1 S25 S33 follows an uncontrolled option through implicit and explicit value changes',
    start: [implicitFrance],
    expected: empty,
    steps: [
      {
        operation: { kind: 'choose', id: 'fr' },
        expected: selected('fr', 'France'),
        commit: 'France',
      },
      {
        operation: { kind: 'edit', id: 'fr', label: 'Frankreich' },
        expected: selected('fr', 'Frankreich'),
      },
      { operation: { kind: 'edit', id: 'fr', value: 'fr' }, expected: selected('fr', 'fr') },
      { operation: { kind: 'edit', id: 'fr', label: 'France' }, expected: selected('fr', 'fr') },
      { operation: { kind: 'choose', id: 'fr' }, expected: selected('fr', 'fr') },
    ],
  },
  {
    name: 'S25 S33 relabels an authored web choice and keeps the native controlled value',
    start: [implicitFrance],
    initialValue: 'France',
    expected: selected('fr', 'France'),
    steps: [
      {
        operation: { kind: 'edit', id: 'fr', label: 'Frankreich' },
        expected: selected('fr', 'Frankreich'),
        nativeExpected: pending('France'),
      },
      {
        operation: { kind: 'attribute', value: 'France' },
        expected: selected('fr', 'Frankreich'),
        nativeExpected: pending('France'),
      },
      {
        operation: { kind: 'insert', option: { id: 'new', label: 'France' } },
        expected: selected('fr', 'Frankreich'),
        nativeExpected: selected('new', 'France'),
      },
      {
        operation: { kind: 'remove', id: 'new' },
        expected: selected('fr', 'Frankreich'),
        nativeExpected: pending('France'),
      },
      {
        operation: { kind: 'edit', id: 'fr', label: 'France' },
        expected: selected('fr', 'France'),
      },
      {
        operation: { kind: 'remove', id: 'fr' },
        expected: empty,
        nativeExpected: pending('France'),
      },
    ],
  },
  {
    name: 'S25 S33 preserves a choice through metadata and resolves a newer host value',
    start: [france, spain],
    initialValue: 'fr',
    expected: selected('fr', 'fr'),
    steps: [
      {
        operation: { kind: 'language', id: 'fr', lang: 'de', dir: 'ltr' },
        expected: selected('fr', 'fr'),
      },
      {
        operation: { kind: 'edit', id: 'fr', label: 'Frankreich' },
        expected: selected('fr', 'fr'),
      },
      { operation: { kind: 'request', value: 'es' }, expected: selected('es', 'es') },
    ],
  },
  {
    name: 'S25 follows an explicit value edit on web and resolves the controlled value on native',
    start: [france, { id: 'other', label: 'France by train', value: 'fr' }],
    initialValue: 'fr',
    expected: selected('fr', 'fr'),
    steps: [
      {
        operation: { kind: 'edit', id: 'fr', value: 'different' },
        expected: selected('fr', 'different'),
        nativeExpected: selected('other', 'fr'),
      },
      {
        operation: { kind: 'edit', id: 'fr', value: 'fr' },
        expected: selected('fr', 'fr'),
        nativeExpected: selected('other', 'fr'),
      },
    ],
  },
  {
    name: 'S25 S33 follows an implicit label after the host removes its value',
    start: [implicitFrance],
    initialValue: 'France',
    expected: selected('fr', 'France'),
    steps: [
      { operation: { kind: 'release' }, expected: selected('fr', 'France') },
      {
        operation: { kind: 'edit', id: 'fr', label: 'Frankreich' },
        expected: selected('fr', 'Frankreich'),
      },
    ],
  },
  {
    name: 'S1 S25 retains a chosen duplicate by identity until that option leaves',
    start: [france, { id: 'other', label: 'France by train', value: 'fr' }],
    initialValue: 'fr',
    expected: selected('fr', 'fr'),
    steps: [
      {
        operation: { kind: 'choose', id: 'other' },
        expected: selected('other', 'fr'),
        commit: 'fr',
      },
      {
        operation: { kind: 'edit', id: 'other', label: 'France en train' },
        expected: selected('other', 'fr'),
      },
      {
        operation: { kind: 'remove', id: 'other' },
        expected: empty,
        nativeExpected: selected('fr', 'fr'),
      },
    ],
  },
  {
    name: 'S25 keeps identity when a duplicate appears before the selected option',
    start: [france],
    initialValue: 'fr',
    expected: selected('fr', 'fr'),
    steps: [
      {
        operation: {
          kind: 'insert',
          option: { id: 'other', label: 'France by train', value: 'fr' },
          before: 'fr',
        },
        expected: selected('fr', 'fr'),
      },
      {
        operation: { kind: 'remove', id: 'fr' },
        expected: empty,
        nativeExpected: selected('other', 'fr'),
      },
      {
        operation: { kind: 'language', id: 'other', lang: 'fr', dir: 'ltr' },
        expected: empty,
        nativeExpected: selected('other', 'fr'),
      },
    ],
  },
  {
    name: 'S5 S25 recovers a controlled native value after a roster refresh',
    start: [france],
    initialValue: 'fr',
    expected: selected('fr', 'fr'),
    steps: [
      {
        operation: { kind: 'replace', options: [] },
        expected: empty,
        nativeExpected: pending('fr'),
      },
      {
        operation: { kind: 'insert', option: spain },
        expected: empty,
        nativeExpected: pending('fr'),
      },
      {
        operation: {
          kind: 'insert',
          option: { id: 'new-fr', value: 'fr', label: 'France refreshed' },
        },
        expected: empty,
        nativeExpected: selected('new-fr', 'fr'),
      },
    ],
  },
  {
    name: 'S24 S25 clears a chosen empty option when the roster replaces it',
    start: [all],
    expected: empty,
    steps: [
      { operation: { kind: 'choose', id: 'all' }, expected: selected('all', ''), commit: '' },
      {
        operation: {
          kind: 'replace',
          options: [{ id: 'replacement', label: 'Every country', value: '' }],
        },
        expected: empty,
      },
    ],
  },
  {
    name: 'S24 S25 clears a nonempty choice even when its replacement has the same value',
    start: [spain],
    expected: empty,
    steps: [
      { operation: { kind: 'choose', id: 'es' }, expected: selected('es', 'es'), commit: 'es' },
      {
        operation: {
          kind: 'replace',
          options: [{ id: 'replacement', label: 'España', value: 'es' }],
        },
        expected: empty,
      },
    ],
  },
  {
    name: 'S24 S25 S33 keeps an empty field empty while remaining options are localized',
    start: [spain, france],
    expected: empty,
    steps: [
      { operation: { kind: 'choose', id: 'es' }, expected: selected('es', 'es'), commit: 'es' },
      { operation: { kind: 'remove', id: 'es' }, expected: empty },
      { operation: { kind: 'language', id: 'fr', lang: 'fr', dir: 'ltr' }, expected: empty },
      { operation: { kind: 'edit', id: 'fr', label: 'France métropolitaine' }, expected: empty },
    ],
  },
  {
    name: 'S15 S34 resets to the authored default after a later property write',
    start: [france, all],
    initialValue: 'fr',
    expected: selected('fr', 'fr'),
    steps: [
      { operation: { kind: 'request', value: '' }, expected: selected('all', '') },
      { operation: { kind: 'reset' }, expected: selected('fr', 'fr') },
    ],
    webOnly: 'form reset',
  },
  {
    name: 'S15 S24 resets to an available empty option without an authored default',
    start: [all],
    expected: empty,
    steps: [{ operation: { kind: 'reset' }, expected: selected('all', '') }],
    webOnly: 'form reset',
  },
  {
    name: 'S15 S34 restores the first empty option on reset after a duplicate was chosen',
    start: [all, { id: 'everywhere', label: 'Everywhere', value: '' }],
    initialValue: '',
    expected: selected('all', ''),
    steps: [
      {
        operation: { kind: 'choose', id: 'everywhere' },
        expected: selected('everywhere', ''),
        commit: '',
      },
      { operation: { kind: 'reset' }, expected: selected('all', '') },
    ],
    webOnly: 'form reset',
  },
  {
    name: 'S15 S25 resolves an authored reset value when the roster arrives later',
    start: [],
    initialValue: 'fr',
    expected: pending('fr'),
    steps: [
      { operation: { kind: 'request', value: 'es' }, expected: pending('es') },
      { operation: { kind: 'reset' }, expected: pending('fr') },
      { operation: { kind: 'insert', option: france }, expected: selected('fr', 'fr') },
    ],
    webOnly: 'form reset',
  },
  {
    name: 'S15 S24 leaves no pending request when an undeclared reset precedes the roster',
    start: [],
    expected: empty,
    steps: [
      { operation: { kind: 'reset' }, expected: empty },
      { operation: { kind: 'insert', option: all }, expected: empty },
    ],
    webOnly: 'form reset',
  },
];
