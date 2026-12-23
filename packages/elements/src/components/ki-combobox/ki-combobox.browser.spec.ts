import { expectFocusRing } from '../../../browser-tests/design-rules';
// @spec:095-ki-combobox
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { settleFrames } from '../../../browser-tests/visual/fixtures';
import { defineCustomElement } from '../../../dist/components/ki-combobox.js';
import { defineCustomElement as defineOption } from '../../../dist/components/ki-option.js';

type Combobox = HTMLElement & {
  value: string | string[];
  loading: boolean;
};

const styles = document.createElement('style');
const fixture = document.createElement('main');
const options = `
  <ki-option value="ana" description="ana@example.com"><span slot="start">AR</span>Ana Ruiz</ki-option>
  <ki-option value="anabel">Anabel Soto</ki-option>
  <ki-option value="juan">Juan Ant\u00f3n</ki-option>`;

beforeAll(() => {
  defineCustomElement();
  defineOption();
  styles.textContent = tokensCss;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  fixture.removeAttribute('dir');
  await parkPointer();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

async function mount(attributes = '', children = options) {
  fixture.innerHTML = `<form><ki-combobox label="Assignee" ${attributes}>${children}</ki-combobox></form>`;
  await expect.element(page.getByRole('combobox', { name: 'Assignee' })).toBeVisible();
  await settleFrames(2);
  const form = fixture.querySelector('form');
  if (!form) throw new Error('Missing form fixture');
  const host = form.firstElementChild as Combobox;
  const input = host.shadowRoot?.querySelector<HTMLInputElement>('input[role="combobox"]');
  if (!input) throw new Error('Missing combo input');
  return { form, host, input, combo: page.getByRole('combobox', { name: 'Assignee' }) };
}

it.each([
  ['contains', 'AN', 3],
  ['starts-with', 'AN', 2],
  ['none', 'AN', 3],
  ['contains', 'juan', 1],
  ['none', 'juan', 3],
])('S1 filters with %s and sends the raw query', async (filter, query, count) => {
  const { host, combo } = await mount(`filter="${filter}"`);
  const queries: string[] = [];
  host.addEventListener('ki-input', (event) => {
    queries.push((event as CustomEvent<{ value: string }>).detail.value);
  });
  await combo.fill(query);
  await expect.element(page.getByRole('listbox')).toBeVisible();
  await expect.poll(() => page.getByRole('option').all().length).toBe(count);
  expect(queries.at(-1)).toBe(query);
  if (filter === 'contains') {
    expect(host.shadowRoot?.querySelector('mark')?.textContent.toLowerCase()).toBe(
      query.toLowerCase(),
    );
  }
});

it('S2 commits an option with its description and decorative start content', async () => {
  const { host, combo } = await mount();
  const changes: (string | string[])[] = [];
  host.addEventListener('change', () => changes.push(host.value));
  await combo.fill('Ana R');
  const option = page.getByRole('option', { name: 'Ana Ruiz', exact: true });
  await expect.element(option).toHaveAccessibleDescription('ana@example.com');
  await expect.element(option.getByText('AR', { exact: true })).toBeVisible();
  await option.click();
  expect(host.value).toBe('ana');
  expect(changes).toEqual(['ana']);
  await expect.element(combo).toHaveValue('Ana Ruiz');
  await expect.element(combo).toHaveAttribute('aria-expanded', 'false');
});

it('S3 creates a trimmed custom value and clears the query', async () => {
  const { host, input, combo } = await mount('multiple allow-custom', '');
  await combo.fill(' search ');
  await page.getByRole('option', { name: 'Add \u201csearch\u201d' }).click();
  await expect.element(page.getByRole('button', { name: 'Remove search' })).toBeVisible();
  expect(host.value).toEqual(['search']);
  expect(input.value).toBe('');
  await combo.fill('SEARCH');
  await expect.element(page.getByRole('option', { name: 'No results' })).toBeVisible();
});

it('S4 replaces open results while the server search loads', async () => {
  const { host, combo } = await mount('filter="none"');
  await combo.fill('An');
  await expect.element(page.getByRole('option', { name: 'Ana Ruiz' })).toBeVisible();
  host.loading = true;
  await expect.element(page.getByRole('option', { name: 'Loading results' })).toBeVisible();
  await expect.element(page.getByRole('status')).toHaveTextContent('Loading results');
  await expect.element(page.getByRole('option', { name: 'Ana Ruiz' })).not.toBeInTheDocument();
  await expectAccessible(fixture);
});

it.each([
  ['{ArrowDown}', 'ana'],
  ['{ArrowUp}', 'juan'],
])(
  'S5 skips disabled rows when opening with %s and commits without moving focus',
  async (arrow, value) => {
    const disabled = '<ki-option disabled>Unavailable</ki-option>';
    const { host, input } = await mount(
      '',
      disabled + options + '<ki-option disabled>Unavailable last</ki-option>',
    );
    input.focus();
    await userEvent.keyboard(`${arrow}{Enter}`);
    await expect.poll(() => host.value).toBe(value);
    expect(host.shadowRoot?.activeElement).toBe(input);
  },
);

it('S5 S20 S22 selects once while Enter is held and submits on the next press', async () => {
  const { host, combo, form } = await mount(
    'name="assignee" value="a"',
    '<ki-option value="a">Alpha</ki-option><ki-option value="b">Beta</ki-option>',
  );
  const save = document.createElement('button');
  save.textContent = 'Save';
  form.append(save);
  const submitted: (FormDataEntryValue | null)[] = [];
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submitted.push(new FormData(form).get('assignee'));
  });
  const downs: boolean[] = [];
  host.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') downs.push(event.repeat);
  });

  await combo.fill('Beta');
  await userEvent.keyboard('{ArrowDown}');
  try {
    await userEvent.keyboard('{Enter>3}');
    expect(downs).toEqual([false, true, true]);
    await expect.element(combo).toHaveValue('Beta');
    await expect.element(combo).toHaveAttribute('aria-expanded', 'false');
    expect(submitted).toEqual([]);
  } finally {
    await userEvent.keyboard('{/Enter}');
  }
  await userEvent.keyboard('{Enter}');
  expect(submitted).toEqual(['b']);
});

it('S6 preserves the query on the first Escape and clears it on the second', async () => {
  const { host, input, combo } = await mount();
  await combo.fill('An');
  await expect.element(combo).toHaveAttribute('aria-expanded', 'true');
  await userEvent.keyboard('{Escape}');
  await expect.element(combo).toHaveAttribute('aria-expanded', 'false');
  expect(input.value).toBe('An');
  expect(host.shadowRoot?.activeElement).toBe(input);
  await userEvent.keyboard('{Escape}');
  await expect.element(combo).toHaveValue('');
});

it.each([
  { attributes: '', query: 'Beta', text: 'Beta', values: ['b'], closed: true },
  { attributes: '', query: ' BeTa ', text: 'Beta', values: ['b'], closed: false },
  { attributes: '', query: 'Be', text: 'Alpha', values: ['a'], closed: true },
  { attributes: 'allow-custom', query: ' Gamma ', text: 'Gamma', values: ['Gamma'], closed: true },
  { attributes: 'allow-custom', query: 'Unavailable', text: 'Alpha', values: ['a'], closed: true },
  { attributes: 'multiple', query: 'Beta', text: '', values: ['a', 'b'], closed: true },
])(
  'S20 resolves "$query" before submitting the form',
  async ({ attributes, query, text, values, closed }) => {
    const { form, input, combo } = await mount(
      `name="assignee" value="a" ${attributes}`,
      `<ki-option value="a">Alpha</ki-option>
        <ki-option value="b">Beta</ki-option>
        <ki-option value="c" disabled>Unavailable</ki-option>`,
    );
    const save = document.createElement('button');
    save.type = 'submit';
    save.textContent = 'Save';
    form.append(save);
    const submissions: { text: string; values: FormDataEntryValue[] }[] = [];
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submissions.push({ text: input.value, values: new FormData(form).getAll('assignee') });
    });

    await combo.fill(query);
    await expect.element(combo).toHaveAttribute('aria-expanded', 'true');
    if (closed) {
      await userEvent.keyboard('{Escape}');
      await expect.element(combo).toHaveAttribute('aria-expanded', 'false');
      expect(input.value).toBe(query);
    }
    await userEvent.keyboard('{Enter}');

    expect(submissions).toEqual([{ text, values }]);
    await expect.element(combo).toHaveValue(text);
  },
);

it.each([
  { filter: 'contains', label: true, suggestions: ['Beta'], text: 'Beta', value: 'b' },
  {
    filter: 'none',
    label: true,
    suggestions: ['Alpha', 'Earlier', 'Beta'],
    text: 'Beta',
    value: 'b',
  },
  {
    filter: 'none',
    label: false,
    suggestions: ['Alpha', 'Earlier'],
    text: 'Earlier',
    value: 'beta',
  },
  { filter: 'starts-with', label: false, suggestions: ['No results'], text: 'Alpha', value: 'a' },
])(
  'S20 resolves label/value collisions in $filter results (exact label: $label)',
  async ({ filter, label, suggestions, text, value }) => {
    const { form, input, combo } = await mount(
      `name="assignee" value="a" filter="${filter}"`,
      '<ki-option value="a">Alpha</ki-option><ki-option value="beta">Earlier</ki-option>' +
        (label ? '<ki-option value="b">Beta</ki-option>' : ''),
    );
    const submitted: [string, FormDataEntryValue | null][] = [];
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submitted.push([input.value, new FormData(form).get('assignee')]);
    });

    await combo.fill('Beta');
    await expect.element(page.getByRole('listbox')).toBeVisible();
    await expect
      .poll(() =>
        page
          .getByRole('option')
          .all()
          .map((option) => option.element().textContent.trim()),
      )
      .toEqual(suggestions);
    await userEvent.keyboard('{Enter}');

    expect(submitted).toEqual([[text, value]]);
    await expect.element(combo).toHaveValue(text);
  },
);

it.each([false, true])(
  'S4 S20 S21 waits for remote results before Enter submits (closed: %s)',
  async (closed) => {
    const { form, host, input, combo } = await mount(
      'name="assignee" value="a" filter="none" loading',
      '<ki-option value="a">Alpha</ki-option>',
    );
    const submissions: [string, FormDataEntryValue | null][] = [];
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submissions.push([input.value, new FormData(form).get('assignee')]);
    });

    await combo.fill('Beta');
    await expect.element(page.getByRole('option', { name: 'Loading results' })).toBeVisible();
    if (closed) {
      await userEvent.keyboard('{Escape}');
      await expect.element(combo).toHaveAttribute('aria-expanded', 'false');
    }
    await userEvent.keyboard('{Enter}');
    expect(submissions).toEqual([]);
    expect(input.value).toBe('Beta');
    expect(new FormData(form).get('assignee')).toBe('a');
    await expect.element(combo).toHaveAttribute('aria-expanded', String(!closed));

    host.insertAdjacentHTML('beforeend', '<ki-option value="b">Beta</ki-option>');
    host.loading = false;
    await settleFrames(2);
    expect(submissions).toEqual([]);
    expect(input.value).toBe('Beta');

    await userEvent.keyboard('{Enter}');
    expect(submissions).toEqual([['Beta', 'b']]);
    await expect.element(combo).toHaveValue('Beta');
  },
);

it('S6 clears a native edit when input and both Escape presses share one render', async () => {
  const { input, combo } = await mount();
  input.focus();
  const pressEscape = () => {
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
  };

  input.value = 'An';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  pressEscape();
  expect(input.value).toBe('An');
  pressEscape();

  await expect.element(combo).toHaveValue('');
  await expect.element(combo).toHaveAttribute('aria-expanded', 'false');
});

it('S7 Backspace removes the last selection from an empty query', async () => {
  const { host, input } = await mount('multiple');
  host.value = ['ana', 'juan'];
  input.focus();
  await userEvent.keyboard('{Backspace}');
  expect(host.value).toEqual(['ana']);
});

it('S8 reports listbox relationships, active option and result count without moving focus', async () => {
  const { host, input, combo } = await mount();
  input.focus();
  await userEvent.keyboard('{ArrowDown}');
  const listbox = page.getByRole('listbox', { name: 'Assignee' });
  const option = page.getByRole('option', { name: 'Ana Ruiz', exact: true });
  await expect.element(listbox).toBeVisible();
  await expect.element(combo).toHaveAttribute('aria-expanded', 'true');
  expect(host.shadowRoot?.getElementById(input.getAttribute('aria-controls') ?? '')).toBe(
    listbox.element(),
  );
  expect(host.shadowRoot?.getElementById(input.getAttribute('aria-activedescendant') ?? '')).toBe(
    option.element(),
  );
  expect(host.shadowRoot?.activeElement).toBe(input);
  await expect.element(page.getByRole('status')).toHaveTextContent('3 results');
  await expectAccessible(fixture);
});

it('S9 removes a named tag and returns focus to the field', async () => {
  const { host, input } = await mount('multiple value=bug', '');
  const remove = page.getByRole('button', { name: 'Remove bug' });
  await expect.element(remove).toBeVisible();
  (remove.element() as HTMLButtonElement).focus();
  await userEvent.keyboard('{Enter}');
  await expect.element(remove).not.toBeInTheDocument();
  expect(host.value).toEqual([]);
  expect(host.shadowRoot?.activeElement).toBe(input);
});

it('S10 submits multiple chosen values in order and omits a fieldset-disabled field', async () => {
  const { form, host } = await mount('multiple name=labels', '');
  host.value = ['bug', 'search'];
  expect(new FormData(form).getAll('labels')).toEqual(['bug', 'search']);
  const fieldset = document.createElement('fieldset');
  fieldset.disabled = true;
  form.append(fieldset);
  fieldset.append(host);
  await expect.element(page.getByRole('combobox')).toBeDisabled();
  expect(new FormData(form).has('labels')).toBe(false);
});

it('S11 requires a chosen value even when the field has a query', async () => {
  const { form, host, combo } = await mount('required error-text="Choose an assignee"');
  await combo.fill('Something');
  expect(form.checkValidity()).toBe(false);
  expect(host.matches(':invalid')).toBe(true);
  await expect.element(combo).toHaveAccessibleDescription('Choose an assignee');
});

it('S12 resets the selection and display', async () => {
  const { form, host, combo } = await mount('name=assignee value=ana');
  host.value = 'juan';
  await expect.element(combo).toHaveValue('Juan Ant\u00f3n');
  form.reset();
  expect(new FormData(form).get('assignee')).toBe('ana');
  await expect.element(combo).toHaveValue('Ana Ruiz');
});

it('S13 themes the popup and active row with the customization tokens', async () => {
  const { host, input } = await mount();
  host.style.setProperty('--ki-combobox-listbox-bg', 'rgb(230, 240, 245)');
  host.style.setProperty('--ki-combobox-option-active-bg', 'rgb(200, 220, 230)');
  input.focus();
  await userEvent.keyboard('{ArrowDown}');
  const listbox = page.getByRole('listbox');
  await expect.element(listbox).toBeVisible();
  const option = page.getByRole('option', { name: 'Ana Ruiz', exact: true }).element();
  expect(getComputedStyle(listbox.element()).backgroundColor).toBe('rgb(230, 240, 245)');
  expect(getComputedStyle(option).backgroundColor).toBe('rgb(200, 220, 230)');
});

it('S16 aligns the popup to the right-hand field edge in RTL', async () => {
  fixture.dir = 'rtl';
  const { host, input } = await mount();
  host.style.inlineSize = '14rem';
  input.focus();
  await userEvent.keyboard('{ArrowDown}');
  const listbox = page.getByRole('listbox');
  await expect.element(listbox).toBeVisible();
  const field = host.shadowRoot?.querySelector('[part="field"]');
  if (!field) throw new Error('Missing field enclosure');
  await expect
    .poll(() =>
      Math.abs(
        listbox.element().getBoundingClientRect().right - field.getBoundingClientRect().right,
      ),
    )
    .toBeLessThan(0.5);
});

it('keeps selected labels when remote results replace the authored options', async () => {
  const { host, combo } = await mount('filter="none" multiple value=ana');
  await combo.fill('juan');
  host.querySelector('ki-option[value="ana"]')?.remove();
  await expect.element(page.getByRole('button', { name: 'Remove Ana Ruiz' })).toBeVisible();
  await expect.element(page.getByRole('option', { name: 'Juan Ant\u00f3n' })).toBeVisible();
  expect(host.value).toEqual(['ana']);
});

it('S23 reports native events only when a choice commits', async () => {
  const { form, host, combo } = await mount('name="assignee"');
  const native: [string, FormDataEntryValue | null][] = [];
  const record = (event: Event) => {
    expect(event.composed).toBe(true);
    native.push([event.type, new FormData(form).get('assignee')]);
  };
  form.addEventListener('input', record);
  form.addEventListener('change', record);
  await combo.fill('Ana');
  expect(native).toEqual([]);
  await page.getByRole('option', { name: /Ana Ruiz/u }).click();
  host.value = 'juan';
  await expect.element(combo).toHaveValue('Juan Antón');
  expect(native).toEqual([
    ['input', 'ana'],
    ['change', 'ana'],
  ]);
});

it('S24 retains the selected tint while a different option is active', async () => {
  const { combo } = await mount(`multiple value='["ana"]'`);
  await combo.click();
  const selected = page.getByRole('option', { name: /Ana Ruiz/u });
  const unselected = page.getByRole('option', { name: 'Anabel Soto' });
  await expect.element(selected).toHaveAttribute('aria-selected', 'true');
  await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
  await expect
    .element(combo)
    .toHaveAttribute(
      'aria-activedescendant',
      page.getByRole('option', { name: 'Juan Antón' }).element().id,
    );
  expect(getComputedStyle(selected.element()).backgroundColor).not.toBe(
    getComputedStyle(unselected.element()).backgroundColor,
  );
});

it('S25 marks chosen options with a trailing check and the active one with the ring', async () => {
  const { combo } = await mount(`multiple value='["ana"]'`);
  await combo.click();
  const chosen = page.getByRole('option', { name: /Ana Ruiz/u });
  await expect.element(chosen).toHaveAttribute('aria-selected', 'true');
  await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
  const active = page.getByRole('option', { name: 'Juan Antón' });
  await expect.element(combo).toHaveAttribute('aria-activedescendant', active.element().id);
  const mark = (option: Element) => getComputedStyle(option, '::after');
  expect(mark(chosen.element()).content).not.toBe('none');
  expect(Number.parseFloat(mark(chosen.element()).borderBlockEndWidth)).toBeGreaterThan(0);
  expect(mark(active.element()).content).toBe('none');
  expect(getComputedStyle(chosen.element()).outlineStyle).toBe('none');
  expect(getComputedStyle(active.element()).outlineStyle).toBe('solid');
  const label = chosen.element().querySelector('.choice-text')?.getBoundingClientRect();
  const check = chosen.element().getBoundingClientRect();
  if (!label) throw new Error('Missing option label');
  // The check trails the label in the reading direction.
  expect(check.right - label.right).toBeGreaterThan(0);
});

it('uses the Input surface and focus treatment for the editable field', async () => {
  const { host } = await mount();
  const field = host.shadowRoot?.querySelector('[part="field"]');
  if (!field) throw new Error('Missing combobox field');
  const witness = document.createElement('span');
  witness.style.backgroundColor = 'var(--ki-input-rest-bg)';
  fixture.append(witness);
  expect(getComputedStyle(field).backgroundColor).toBe(getComputedStyle(witness).backgroundColor);
  await userEvent.tab();
  expectFocusRing(field);
});

it('S26 a hidden label leaves the screen, keeps naming the field and spares the help text', async () => {
  const { host } = await mount('label-hidden help-text="Search by name"');

  await expect.element(page.getByRole('combobox', { name: 'Assignee' })).toBeInTheDocument();
  const label = host.shadowRoot?.querySelector('[part="label"]');
  if (!(label instanceof HTMLElement)) throw new Error('missing label part');
  await expect
    .poll(() => getComputedStyle(label).clipPath, { message: 'the label is out of view' })
    .toBe('inset(50%)');
  // Still rendered (never display: none), so it keeps naming the control.
  expect(label.getClientRects()).toHaveLength(1);
  await expect.element(page.getByText('Search by name', { exact: true })).toBeVisible();

  host.removeAttribute('label-hidden');
  await expect.poll(() => getComputedStyle(label).clipPath).toBe('none');
});

const cities = `
  <ki-option value="agp">M\u00e1laga</ki-option>
  <ki-option value="si">Si</ki-option>
  <ki-option value="yes">S\u00ed</ki-option>`;

it.each([
  ['', 'malaga', 'agp'],
  ['', 's\u00ed', 'yes'],
  ['', 'si', 'si'],
  ['allow-custom', 'Malaga', 'Malaga'],
])('S3 ignores accents while searching and on Enter (%s %s)', async (attributes, query, value) => {
  const { form, host, combo } = await mount(attributes, cities);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
  });
  await combo.fill(query);
  await expect.element(page.getByRole('listbox')).toBeVisible();
  if (query === 'malaga') {
    expect(host.shadowRoot?.querySelector('mark')?.textContent).toBe('M\u00e1laga');
  }
  await userEvent.keyboard('{Enter}');
  await expect.poll(() => host.value).toBe(value);
});

it.each(['{Tab}', '{Enter}', 'blur'])(
  'S11 empties a single choice whose text was deleted, leaving with %s',
  async (leave) => {
    const { form, host, input, combo } = await mount('name="who" value="ana" required');
    form.addEventListener('submit', (event) => {
      event.preventDefault();
    });
    const events: string[] = [];
    for (const type of ['input', 'change']) {
      host.addEventListener(type, () => events.push(`${type}:${String(host.value)}`));
    }
    await combo.fill('');
    if (leave === 'blur') input.blur();
    else await userEvent.keyboard(leave);
    await expect.poll(() => host.value).toBe('');
    await settleFrames(2);
    expect(input.value).toBe('');
    expect(events).toEqual(['input:', 'change:']);
    expect(new FormData(form).get('who')).toBeNull();
    expect(form.checkValidity()).toBe(false);
  },
);

it('S11 empties a deleted choice on Enter outside a form', async () => {
  const { host, combo } = await mount('value="ana"');
  fixture.append(host);
  await settleFrames(2);
  await combo.fill('');
  await userEvent.keyboard('{Enter}');
  await expect.poll(() => host.value).toBe('');
});

it('S7 keeps multiple selections when the empty query is left', async () => {
  const { host, combo } = await mount('multiple value=\'["ana"]\'');
  await combo.fill('x');
  await combo.fill('');
  await userEvent.keyboard('{Tab}');
  await settleFrames(2);
  expect(host.value).toEqual(['ana']);
});
