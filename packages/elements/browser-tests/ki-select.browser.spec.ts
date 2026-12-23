// @spec:062-solid-surface-background
import material3Css from '@kimen/tokens/css/material3?raw';
// @spec:005-ki-select
// @spec:067-merge-friendly-checks
// Real-browser tests consume the BUILT custom-elements output (what ships is
// what is asserted), never internals (Art. III).
import tokensCss from '@kimen/tokens/css?raw';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { defineCustomElement as defineKiDialog } from '../dist/components/ki-dialog.js';
import { defineCustomElement as defineKiInput } from '../dist/components/ki-input.js';
import { defineCustomElement as defineKiMenu } from '../dist/components/ki-menu.js';
import { defineCustomElement as defineKiOption } from '../dist/components/ki-option.js';
import { defineCustomElement as defineKiSelect } from '../dist/components/ki-select.js';
import { expectAccessible } from './axe';
import { hasVisibleShadow } from './contracts';
import { repaintedUnderForcedDark } from './color-scheme';
import { selectValueCases, type Choice } from './fixtures/select-value-cases';
import { disableComponentEffectShadows } from './flat-effects';
import { moveToNewParent } from './reconnect';
import { resolvedShadowToken } from './resolved-token';

type KiSelectElement = HTMLElement & {
  value: string;
  disabled: boolean;
  required: boolean;
  readonly validationMessage?: string;
};

interface SelectAxNode {
  role: string;
  name: string;
  value: unknown;
  language: unknown;
  domLanguage?: unknown;
  nodeId?: string;
  ancestors?: string[];
  controls?: string[];
  activeDescendants?: string[];
  focused: boolean;
}

const browserCommands = commands as unknown as {
  ariaSnapshot: (selector: string) => Promise<string>;
  accessibilityTree: (languageNames: string[]) => Promise<SelectAxNode[] | null>;
  inspectCommittedSelectLanguage: (css: string) => Promise<{
    focused: boolean;
    stillFocused: boolean;
    optionLanguage?: string;
    inheritedOptionLanguage?: string;
    committedLanguage?: string;
    inheritedLanguage?: string;
    unrelatedText: boolean;
    committed: string[];
    inherited: string[];
  } | null>;
  emulateReducedMotion: (value: 'reduce' | 'no-preference' | null) => Promise<void>;
  setMousePressed: (selector: string | null) => Promise<void>;
  installClock: () => Promise<void>;
  pauseClock: () => Promise<void>;
  fastForwardClock: (milliseconds: number) => Promise<void>;
  resumeClock: () => Promise<void>;
};

beforeAll(() => {
  defineKiSelect();
  defineKiOption();
  defineKiInput();
  defineKiMenu();
  defineKiDialog();
});

function cleanup(): void {
  document.body.replaceChildren();
  document.documentElement.removeAttribute('dir');
  document.documentElement.removeAttribute('data-ki-theme');
  document.documentElement.removeAttribute('data-ki-color-scheme');
}

async function mountSelect(
  attrs = '',
  options = `
    <ki-option value="es">Spain</ki-option>
    <ki-option value="fr">France</ki-option>
    <ki-option value="pt">Portugal</ki-option>
  `,
): Promise<KiSelectElement> {
  cleanup();
  const style = document.createElement('style');
  style.textContent = tokensCss;
  const main = document.createElement('main');
  main.innerHTML = `<ki-select label="Country" placeholder="Choose a country" ${attrs}>${options}</ki-select><button id="after" tabindex="0">After</button>`;
  document.body.append(style, main);
  await customElements.whenDefined('ki-select');
  await customElements.whenDefined('ki-option');
  const el = main.querySelector('ki-select') as KiSelectElement;
  await new Promise((resolve) => requestAnimationFrame(resolve));
  await new Promise((resolve) => requestAnimationFrame(resolve));
  return el;
}

async function mountForm(
  attrs = '',
  options?: string,
): Promise<{
  form: HTMLFormElement;
  el: KiSelectElement;
}> {
  const el = await mountSelect(`name="country" ${attrs}`, options);
  const mainElement = main();
  const form = document.createElement('form');
  while (mainElement.firstChild) {
    form.append(mainElement.firstChild);
  }
  mainElement.append(form);
  await new Promise((resolve) => requestAnimationFrame(resolve));
  return { form, el };
}

function trigger(el: KiSelectElement): HTMLButtonElement {
  const button = el.shadowRoot?.querySelector<HTMLButtonElement>('[part="trigger"]');
  expect(button).toBeInstanceOf(HTMLButtonElement);
  if (!button) {
    throw new Error('missing trigger');
  }
  return button;
}

function valueText(el: KiSelectElement): string {
  return el.shadowRoot?.querySelector('[part="value"]')?.textContent.trim() ?? '';
}

function rows(el: KiSelectElement): HTMLElement[] {
  return [...(el.shadowRoot?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])];
}

function rowAt(el: KiSelectElement, index: number): HTMLElement {
  const row = rows(el)[index];
  expect(row).toBeInstanceOf(HTMLElement);
  if (!row) {
    throw new Error(`missing row ${String(index)}`);
  }
  return row;
}

function main(): HTMLElement {
  const element = document.querySelector('main');
  expect(element).toBeInstanceOf(HTMLElement);
  if (!element) {
    throw new Error('missing main');
  }
  return element;
}

/** An option whose value is assigned as a property, as framework wrappers do. */
function propertyOption(value: string, label: string): HTMLElement {
  return Object.assign(document.createElement('ki-option'), { value, textContent: label });
}

function activeSelectOption(tree: readonly SelectAxNode[]): SelectAxNode | undefined {
  const field = tree.find(({ role, name }) => role === 'combobox' && name === 'País');
  const popup = tree.find(
    ({ role, nodeId }) =>
      role === 'listbox' && nodeId !== undefined && field?.controls?.includes(nodeId),
  );
  const popupId = popup?.nodeId;
  if (popupId === undefined) return undefined;
  return tree.find(
    (node) =>
      node.role === 'option' &&
      node.ancestors?.includes(popupId) &&
      (node.focused ||
        (field?.focused &&
          node.nodeId !== undefined &&
          field.activeDescendants?.includes(node.nodeId))),
  );
}

describe('shared Select value model', () => {
  it.each([false, true])(
    'S1 S25 settles the click through a focus-time roster replacement (later write: %s)',
    async (writeAfterFocus) => {
      const { el, form } = await mountForm(
        'value="fr"',
        '<ki-option value="fr">France</ki-option><ki-option value="es">Spain</ki-option>',
      );
      const control = trigger(el);
      const seen: [string, string, FormDataEntryValue | null][] = [];
      const record = (event: Event) => {
        seen.push([event.type, el.value, new FormData(form).get('country')]);
      };
      el.addEventListener('input', record);
      el.addEventListener('change', (event) => {
        record(event);
        if (writeAfterFocus) el.value = 'pt';
      });
      control.click();
      await expect.element(control).toHaveAttribute('aria-expanded', 'true');
      expect(el.shadowRoot?.activeElement).not.toBe(control);
      control.addEventListener(
        'focus',
        (event) => {
          record(event);
          el.innerHTML =
            '<ki-option value="fr">France</ki-option><ki-option value="pt">Portugal</ki-option>';
          el.value = 'fr';
        },
        { once: true },
      );

      rowAt(el, 1).click();

      expect(seen).toEqual([
        ['focus', 'es', 'es'],
        ['input', 'es', 'es'],
        ['change', 'es', 'es'],
      ]);
      await expect.poll(() => valueText(el)).toBe(writeAfterFocus ? 'Portugal' : 'France');
      expect(new FormData(form).get('country')).toBe(writeAfterFocus ? 'pt' : 'fr');
    },
  );

  it.each([false, true])(
    'S1 S25 ignores a displaced row click with a same-turn write (%s)',
    async (write) => {
      const { el, form } = await mountForm(
        'value="fr"',
        '<ki-option value="fr">France</ki-option><ki-option value="es">Spain</ki-option>',
      );
      const input = vi.fn();
      const change = vi.fn();
      el.addEventListener('input', input);
      el.addEventListener('change', change);
      trigger(el).click();
      await expect.element(trigger(el)).toHaveAttribute('aria-expanded', 'true');
      const stale = rowAt(el, 1);

      el.innerHTML = `
      <ki-option value="fr">France métropolitaine</ki-option>
      <ki-option value="es">España</ki-option>`;
      if (write) el.value = 'fr';
      stale.click();

      await expect
        .poll(() => rows(el).map((row) => row.textContent.trim()))
        .toEqual(['France métropolitaine', 'España']);
      expect(valueText(el)).toBe(write ? 'France métropolitaine' : 'Choose a country');
      expect(new FormData(form).get('country')).toBe(write ? 'fr' : null);
      expect(input).not.toHaveBeenCalled();
      expect(change).not.toHaveBeenCalled();
    },
  );

  it.each(selectValueCases)('$name', async ({ start, initialValue, expected, steps }) => {
    function optionElement(choice: Choice): HTMLKiOptionElement {
      const option = document.createElement('ki-option');
      option.dataset.choice = choice.id;
      option.textContent = choice.label;
      if (choice.value !== undefined) option.setAttribute('value', choice.value);
      return option;
    }
    const { el, form } = await mountForm(
      initialValue === undefined ? '' : `value="${initialValue}"`,
      start.map((choice) => optionElement(choice).outerHTML).join(''),
    );
    const option = (id: string) => {
      const node = el.querySelector<HTMLKiOptionElement>(`[data-choice="${id}"]`);
      if (!node) throw new Error(`Missing choice ${id}`);
      return node;
    };
    const choices = () => [...el.querySelectorAll('ki-option')];
    const input = vi.fn();
    const change = vi.fn();
    el.addEventListener('input', input);
    el.addEventListener('change', change);
    async function check({ selected, formValue }: typeof expected) {
      await expect
        .poll(() => rows(el).map((row) => row.textContent.trim()))
        .toEqual(choices().map((choice) => choice.textContent.trim()));
      await expect
        .poll(() => valueText(el))
        .toBe(selected === null ? 'Choose a country' : option(selected).textContent.trim());
      expect(el.value).toBe(formValue ?? '');
      expect(new FormData(form).get('country')).toBe(formValue);
      expect(rows(el).findIndex((row) => row.getAttribute('aria-selected') === 'true')).toBe(
        selected === null ? -1 : choices().indexOf(option(selected)),
      );
    }
    await check(expected);
    for (const step of steps) {
      input.mockClear();
      change.mockClear();
      const op = step.operation;
      switch (op.kind) {
        case 'request':
          el.value = op.value;
          break;
        case 'attribute':
          el.setAttribute('value', op.value);
          break;
        case 'release':
          el.removeAttribute('value');
          break;
        case 'insert': {
          const next = op.before === undefined ? null : option(op.before);
          el.insertBefore(optionElement(op.option), next);
          break;
        }
        case 'edit': {
          const target = option(op.id);
          if (op.label !== undefined) target.textContent = op.label;
          if (op.value === null) target.removeAttribute('value');
          else if (op.value !== undefined) target.setAttribute('value', op.value);
          break;
        }
        case 'language': {
          const target = option(op.id);
          target.lang = op.lang;
          target.dir = op.dir;
          const index = choices().indexOf(target);
          await expect.poll(() => rowAt(el, index).lang).toBe(op.lang);
          expect(rowAt(el, index).querySelector('span')?.dir).toBe(op.dir);
          break;
        }
        case 'remove':
          option(op.id).remove();
          break;
        case 'replace':
          el.replaceChildren(...op.options.map(optionElement));
          if (op.request !== undefined) el.value = op.request;
          break;
        case 'choose': {
          trigger(el).click();
          await expect.element(trigger(el)).toHaveAttribute('aria-expanded', 'true');
          rowAt(el, choices().indexOf(option(op.id))).click();
          break;
        }
        case 'reset':
          form.reset();
          break;
      }
      await check(step.expected);
      expect(input).toHaveBeenCalledTimes(step.commit === undefined ? 0 : 1);
      expect(change).toHaveBeenCalledTimes(step.commit === undefined ? 0 : 1);
    }
  });
});

describe('ki-select in a real browser', () => {
  it('S2 renders closed with the placeholder and hidden options', async () => {
    const el = await mountSelect();

    expect(trigger(el).getAttribute('role')).toBe('combobox');
    expect(trigger(el).getAttribute('aria-expanded')).toBe('false');
    expect(valueText(el)).toBe('Choose a country');
    expect(el.shadowRoot?.querySelector('[part="listbox"]')?.hasAttribute('hidden')).toBe(true);
  });

  it('S35 a hidden label leaves the screen, keeps naming the field and spares the help text', async () => {
    const el = await mountSelect('label-hidden help-text="Filters the list below"');

    await expect.element(page.getByRole('combobox', { name: 'Country' })).toBeInTheDocument();
    const label = el.shadowRoot?.querySelector('[part="label"]');
    if (!(label instanceof HTMLElement)) throw new Error('missing label part');
    await expect
      .poll(() => getComputedStyle(label).clipPath, { message: 'the label is out of view' })
      .toBe('inset(50%)');
    // Still rendered (never display: none), so it keeps naming the control.
    expect(label.getClientRects()).toHaveLength(1);
    await expect.element(page.getByText('Filters the list below', { exact: true })).toBeVisible();

    el.removeAttribute('label-hidden');
    await expect.poll(() => getComputedStyle(label).clipPath).toBe('none');
  });

  it('S15 S24 resets an omitted declaration to the empty-valued option', async () => {
    const { el, form } = await mountForm('', '<ki-option value="">All</ki-option>');
    expect(el.hasAttribute('value')).toBe(false);
    expect(valueText(el)).toBe('Choose a country');
    expect(new FormData(form).has('country')).toBe(false);
    const input = vi.fn();
    const change = vi.fn();
    el.addEventListener('input', input);
    el.addEventListener('change', change);

    form.reset();

    await expect.poll(() => valueText(el)).toBe('All');
    expect(new FormData(form).get('country')).toBe('');
    expect(input).not.toHaveBeenCalled();
    expect(change).not.toHaveBeenCalled();
  });

  it('S15 S24 leaves a select unselected when reset precedes the undeclared options', async () => {
    const { el, form } = await mountForm('', '');
    const declared = el.cloneNode() as KiSelectElement;
    declared.setAttribute('name', 'declared');
    declared.setAttribute('value', '');
    form.append(declared);
    await expect.poll(() => valueText(declared)).toBe('Choose a country');

    form.reset();
    expect([...new FormData(form)]).toEqual([]);
    el.append(propertyOption('', 'All'));
    declared.append(propertyOption('', 'All'));

    await expect.poll(() => rows(el).length).toBe(1);
    await expect.poll(() => valueText(declared)).toBe('All');
    expect(valueText(el)).toBe('Choose a country');
    expect([...new FormData(form)]).toEqual([['declared', '']]);
  });

  it.each([false, true])(
    'S34 submits empty only for authored requests on first connection (late options: %s)',
    async (late) => {
      cleanup();
      const form = document.createElement('form');
      form.innerHTML = `
        <ki-select name="omitted" label="Country" placeholder="Choose a country"></ki-select>
        <ki-select name="property" label="Country" placeholder="Choose a country"></ki-select>
        <ki-select name="attribute" label="Country" placeholder="Choose a country" value=""></ki-select>
      `;
      const selects = [...form.querySelectorAll<KiSelectElement>('ki-select')];
      const property = selects.find((select) => select.getAttribute('name') === 'property');
      if (!property) throw new Error('missing property fixture');
      property.value = '';
      const addOptions = () => {
        for (const select of selects) select.append(propertyOption('', 'All'));
      };
      if (!late) addOptions();
      document.body.append(form);
      if (late) {
        await expect
          .poll(() => selects.map(valueText))
          .toEqual(['Choose a country', 'Choose a country', 'Choose a country']);
        expect([...new FormData(form)]).toEqual([]);
        addOptions();
      }

      await expect.poll(() => selects.map((select) => rows(select).length)).toEqual([1, 1, 1]);
      expect(selects.map(valueText)).toEqual(['Choose a country', 'All', 'All']);
      expect([...new FormData(form)]).toEqual([
        ['property', ''],
        ['attribute', ''],
      ]);
    },
  );

  it.each([false, true])(
    'S34 treats a same-empty bare property write as a request (late options: %s)',
    async (late) => {
      const { el, form } = await mountForm('', late ? '' : '<ki-option value="">All</ki-option>');
      const changed = vi.fn();
      el.addEventListener('change', changed);
      el.addEventListener('input', changed);
      expect(el.value).toBe('');
      expect(valueText(el)).toBe('Choose a country');
      expect(new FormData(form).has('country')).toBe(false);

      el.value = '';
      if (late) el.append(propertyOption('', 'All'));

      await expect.poll(() => valueText(el)).toBe('All');
      expect(new FormData(form).get('country')).toBe('');
      expect(el.hasAttribute('value')).toBe(false);
      expect(changed).not.toHaveBeenCalled();
    },
  );

  it.each([false, true])(
    'S34 accepts an empty HTML value set after mount (late options: %s)',
    async (late) => {
      const options = '<ki-option value="">All</ki-option><ki-option value="fr">France</ki-option>';
      const { el, form } = await mountForm('', late ? '' : options);
      const changed = vi.fn();
      form.addEventListener('change', changed);
      form.addEventListener('input', changed);
      expect(valueText(el)).toBe('Choose a country');
      expect(new FormData(form).has('country')).toBe(false);
      el.setAttribute('value', '');
      if (late) {
        el.append(propertyOption('fr', 'France'));
        await expect.poll(() => rows(el).length).toBe(1);
        expect(valueText(el)).toBe('Choose a country');
        el.prepend(propertyOption('', 'All'));
      }
      await expect.poll(() => valueText(el)).toBe('All');
      expect(new FormData(form).get('country')).toBe('');

      el.value = 'fr';
      await expect.poll(() => valueText(el)).toBe('France');
      el.value = '';
      await expect.poll(() => valueText(el)).toBe('All');
      expect(new FormData(form).get('country')).toBe('');
      expect(changed).not.toHaveBeenCalled();
    },
  );

  it.each([
    { earlier: '', latest: 'fr', label: 'France' },
    { earlier: 'fr', latest: '', label: 'All' },
  ])(
    'S34 honors the latest bare property request before first render ($label)',
    async ({ earlier, latest, label }) => {
      cleanup();
      const el = document.createElement('ki-select');
      el.setAttribute('label', 'Country');
      el.value = earlier;
      el.value = latest;
      el.append(propertyOption('', 'All'), propertyOption('fr', 'France'));
      document.body.append(el);

      await expect.poll(() => valueText(el)).toBe(label);
      expect(el.value).toBe(latest);
    },
  );

  it('S1 selects France by pointer and emits composed input before change', async () => {
    const el = await mountSelect();
    const events: string[] = [];
    el.addEventListener('input', (event) => events.push(`input:${String(event.composed)}`));
    el.addEventListener('change', (event) => events.push(`change:${String(event.composed)}`));

    trigger(el).click();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    rows(el)[1]?.click();
    await new Promise((resolve) => requestAnimationFrame(resolve));

    expect(valueText(el)).toBe('France');
    expect(el.value).toBe('fr');
    expect(events).toEqual(['input:true', 'change:true']);
  });

  it('S3 S4 disabled select and disabled option are inert', async () => {
    const disabledSelect = await mountSelect('disabled');
    trigger(disabledSelect).click();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(trigger(disabledSelect).getAttribute('aria-expanded')).toBe('false');

    const el = await mountSelect(
      '',
      `<ki-option value="es">Spain</ki-option><ki-option value="fr" disabled>France</ki-option>`,
    );
    trigger(el).click();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    rows(el)[1]?.click();
    expect(el.value).toBe('');
    expect(valueText(el)).toBe('Choose a country');
  });

  it('S1 choosing the option that is already selected closes without input or change events', async () => {
    const el = await mountSelect('value="fr"');
    const events: string[] = [];
    el.addEventListener('input', () => events.push('input'));
    el.addEventListener('change', () => events.push('change'));

    await userEvent.click(trigger(el));
    await expect.element(trigger(el)).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(rowAt(el, 1));

    await expect.element(trigger(el)).toHaveAttribute('aria-expanded', 'false');
    expect(el.value).toBe('fr');
    expect(events).toEqual([]);
  });

  it('S3 disabling a select while its options are open closes them', async () => {
    const el = await mountSelect();
    const button = trigger(el);
    const listbox = el.shadowRoot?.querySelector('[role="listbox"]');

    await userEvent.click(button);
    await expect.element(button).toHaveAttribute('aria-activedescendant', rowAt(el, 0).id);
    el.disabled = true;

    await expect.element(button).toHaveAttribute('aria-expanded', 'false');
    expect(button.disabled).toBe(true);
    expect(button.hasAttribute('aria-activedescendant')).toBe(false);
    expect(listbox?.matches(':popover-open')).toBe(false);
  });

  // Select-only combobox (APG): DOM focus stays on the combobox while the
  // options are pointed at through aria-activedescendant. A real pointer press
  // moves focus onto the pressed row, and the row is then hidden with the
  // popup — so these use real clicks, not element.click().
  it('S1 choosing an option with the pointer returns focus to the trigger', async () => {
    const el = await mountSelect();

    await userEvent.click(trigger(el));
    await expect.element(trigger(el)).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(rowAt(el, 1));

    expect(el.value).toBe('fr');
    await expect.element(trigger(el)).toHaveAttribute('aria-expanded', 'false');
    expect(document.activeElement).toBe(el);
    expect(el.shadowRoot?.activeElement).toBe(trigger(el));
  });

  it('S4 pressing a disabled option keeps the open select operable from the keyboard', async () => {
    const el = await mountSelect(
      '',
      `<ki-option value="es">Spain</ki-option><ki-option value="fr" disabled>France</ki-option>`,
    );

    await userEvent.click(trigger(el));
    await expect.element(trigger(el)).toHaveAttribute('aria-expanded', 'true');
    // force: the row is exposed unavailable, so the driver would wait for it.
    await userEvent.click(rowAt(el, 1), { force: true });

    expect(trigger(el).getAttribute('aria-expanded')).toBe('true');
    expect(el.shadowRoot?.activeElement).toBe(trigger(el));
    await userEvent.keyboard('{Escape}');
    await expect.element(trigger(el)).toHaveAttribute('aria-expanded', 'false');
  });

  it('S5 S25 falls back to placeholder for dangling values and removed selections silently', async () => {
    const dangling = await mountSelect('value="atlantis"');
    expect(dangling.value).toBe('');
    expect(valueText(dangling)).toBe('Choose a country');

    const el = await mountSelect('value="fr"');
    const changes: Event[] = [];
    el.addEventListener('change', (event) => changes.push(event));
    expect(valueText(el)).toBe('France');
    el.querySelector('ki-option[value="fr"]')?.remove();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(el.value).toBe('');
    expect(valueText(el)).toBe('Choose a country');
    expect(changes).toHaveLength(0);
  });

  it('S24 S25 clears a committed empty selection when its option is replaced', async () => {
    const { el, form } = await mountForm('', '<ki-option value="">All</ki-option>');
    const events = vi.fn();
    el.addEventListener('input', events);
    el.addEventListener('change', events);
    trigger(el).focus();
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect.poll(() => valueText(el)).toBe('All');
    expect(new FormData(form).get('country')).toBe('');
    expect(el.hasAttribute('value')).toBe(false);
    expect(events).toHaveBeenCalledTimes(2);
    events.mockClear();

    el.replaceChildren(propertyOption('', 'Every country'));

    await expect.poll(() => rowAt(el, 0).textContent).toBe('Every country');
    expect(valueText(el)).toBe('Choose a country');
    expect(el.value).toBe('');
    expect(new FormData(form).has('country')).toBe(false);
    expect(events).not.toHaveBeenCalled();
  });

  it('S24 S25 S33 keeps the placeholder and omits the entry when remaining options are localized', async () => {
    const { el, form } = await mountForm('value="fr"');
    const events = vi.fn();
    el.addEventListener('input', events);
    el.addEventListener('change', events);
    trigger(el).focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(trigger(el)).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Home}{Enter}');
    await expect.poll(() => valueText(el)).toBe('Spain');
    expect(new FormData(form).get('country')).toBe('es');
    events.mockClear();

    const spain = el.querySelector('ki-option[value="es"]');
    const france = el.querySelector('ki-option[value="fr"]');
    if (!spain || !france) throw new Error('missing localization options');
    spain.remove();
    await expect.poll(() => valueText(el)).toBe('Choose a country');
    expect(new FormData(form).has('country')).toBe(false);

    france.setAttribute('lang', 'fr');
    await expect.poll(() => rowAt(el, 0).lang).toBe('fr');
    expect(valueText(el)).toBe('Choose a country');
    expect(new FormData(form).has('country')).toBe(false);

    france.setAttribute('dir', 'ltr');
    france.textContent = 'France métropolitaine';
    await expect.poll(() => rowAt(el, 0).textContent).toBe('France métropolitaine');
    expect(rowAt(el, 0).querySelector('span')?.dir).toBe('ltr');
    expect(valueText(el)).toBe('Choose a country');
    expect(el.value).toBe('');
    expect(new FormData(form).has('country')).toBe(false);
    expect(events).not.toHaveBeenCalled();
  });

  it('S11 resolves a value assigned as a property before options are slotted (framework path)', async () => {
    // Frameworks (React/Vue/Angular) set the `value` PROPERTY after the host
    // connects and often before child <ki-option>s upgrade. The requested value
    // must survive until the roster is built, not be discarded as unmatched.
    cleanup();
    const style = document.createElement('style');
    style.textContent = tokensCss;
    const main = document.createElement('main');
    document.body.append(style, main);
    const el = document.createElement('ki-select') as KiSelectElement;
    el.setAttribute('label', 'Country');
    el.setAttribute('placeholder', 'Choose a country');
    main.append(el);
    await customElements.whenDefined('ki-select');
    el.value = 'fr';
    for (const [value, label] of [
      ['es', 'Spain'],
      ['fr', 'France'],
      ['pt', 'Portugal'],
    ] as const) {
      const option = document.createElement('ki-option');
      option.setAttribute('value', value);
      option.textContent = label;
      el.append(option);
    }
    await customElements.whenDefined('ki-option');
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(el.value).toBe('fr');
    expect(valueText(el)).toBe('France');
  });

  it('S13 a tree built from properties before it is inserted preselects, shows and submits its value', async () => {
    // What @kimen/react does: every prop is assigned as a property, on the
    // options too, and the finished tree is inserted at once.
    cleanup();
    const style = document.createElement('style');
    style.textContent = tokensCss;
    const main = document.createElement('main');
    const form = document.createElement('form');
    const el = Object.assign(document.createElement('ki-select'), {
      label: 'Country',
      name: 'country',
      placeholder: 'Choose a country',
      value: 'fr',
    }) as KiSelectElement;
    el.append(
      propertyOption('es', 'Spain'),
      propertyOption('fr', 'France'),
      propertyOption('pt', 'Portugal'),
    );
    form.append(el);
    main.append(form);
    document.body.append(style, main);

    await expect.poll(() => valueText(el)).toBe('France');
    expect(el.value).toBe('fr');
    expect(new FormData(form).get('country')).toBe('fr');
  });

  it('S11 a requested value waits for its option while options carrying other values arrive first', async () => {
    // Streamed generated UI and async lists: the value is set once, the
    // options come one at a time, and nobody sets the value again.
    cleanup();
    const style = document.createElement('style');
    style.textContent = tokensCss;
    const main = document.createElement('main');
    const el = Object.assign(document.createElement('ki-select'), {
      label: 'Country',
      placeholder: 'Choose a country',
    }) as KiSelectElement;
    main.append(el);
    document.body.append(style, main);
    await expect.poll(() => valueText(el)).toBe('Choose a country');
    el.value = 'fr';

    el.append(propertyOption('es', 'Spain'));
    await expect.poll(() => rows(el)).toHaveLength(1);
    expect(valueText(el)).toBe('Choose a country');
    expect(el.value).toBe('');

    el.append(propertyOption('fr', 'France'));

    await expect.poll(() => valueText(el)).toBe('France');
    expect(el.value).toBe('fr');
  });

  it('S25 an option that takes the requested value later becomes the selection', async () => {
    const el = await mountSelect();
    el.value = 'de';
    await expect.poll(() => valueText(el)).toBe('Choose a country');

    const portugal = el.querySelector<HTMLElement & { value?: string }>('ki-option[value="pt"]');
    if (portugal === null) {
      throw new Error('missing option');
    }
    portugal.value = 'de';

    await expect.poll(() => valueText(el)).toBe('Portugal');
    expect(el.value).toBe('de');
  });

  it('S5 a request replaced by another value is not honoured when its option arrives late', async () => {
    const el = await mountSelect();
    el.value = 'de';
    el.value = 'es';

    el.append(propertyOption('de', 'Germany'));

    await expect.poll(() => rows(el)).toHaveLength(4);
    expect(el.value).toBe('es');
    expect(valueText(el)).toBe('Spain');
  });

  it('S1 the option the user chooses is not displaced by a late option that carries an earlier request', async () => {
    const el = await mountSelect();
    el.value = 'de';
    await userEvent.click(trigger(el));
    await userEvent.click(rowAt(el, 1));
    expect(el.value).toBe('fr');

    el.append(propertyOption('de', 'Germany'));

    await expect.poll(() => rows(el)).toHaveLength(4);
    expect(el.value).toBe('fr');
    expect(valueText(el)).toBe('France');
  });

  it('S4 an option disabled after the select moved to another parent cannot be chosen', async () => {
    const el = await mountSelect('value="es"');
    moveToNewParent(el);

    el.querySelector('ki-option[value="fr"]')?.setAttribute('disabled', '');

    await expect.poll(() => rowAt(el, 1).getAttribute('aria-disabled')).toBe('true');
    await userEvent.click(trigger(el));
    rowAt(el, 1).click();
    expect(el.value).toBe('es');
    expect(valueText(el)).toBe('Spain');
  });

  it('S2 an option relabelled after the select moved to another parent shows its new text', async () => {
    const el = await mountSelect('value="fr"');
    moveToNewParent(el);

    const france = el.querySelector('ki-option[value="fr"]');
    if (france === null) {
      throw new Error('missing option');
    }
    france.textContent = 'République française';

    await expect.poll(() => valueText(el)).toBe('République française');
    expect(rowAt(el, 1).textContent).toBe('République française');
  });

  it('S4 options edited while the select was out of the document are current when it returns', async () => {
    const el = await mountSelect('value="es"');
    const parent = el.parentElement;
    if (parent === null) {
      throw new Error('missing parent');
    }

    el.remove();
    el.querySelector('ki-option[value="fr"]')?.setAttribute('disabled', '');
    parent.prepend(el);

    await expect.poll(() => rowAt(el, 1).getAttribute('aria-disabled')).toBe('true');
  });

  it('S25 clears value to "" when every option is removed after a selection (FR-004 edge)', async () => {
    // The retention that keeps a pre-roster value must NOT keep a value once
    // options have existed and then all disappear — the selection is gone.
    const el = await mountSelect('value="fr"');
    expect(el.value).toBe('fr');
    for (const option of [...el.querySelectorAll('ki-option')]) {
      option.remove();
    }
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(el.value).toBe('');
    expect(valueText(el)).toBe('Choose a country');
  });

  it('S20 outside pointerdown closes without changing selection or events', async () => {
    const el = await mountSelect('value="es"');
    const events: Event[] = [];
    el.addEventListener('change', (event) => events.push(event));
    trigger(el).click();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
    await new Promise((resolve) => requestAnimationFrame(resolve));

    expect(trigger(el).getAttribute('aria-expanded')).toBe('false');
    expect(valueText(el)).toBe('Spain');
    expect(events).toHaveLength(0);
  });

  it('S20 moving focus outside the open select closes it without committing', async () => {
    const el = await mountSelect('value="es"');
    const events: Event[] = [];
    el.addEventListener('change', (event) => events.push(event));

    trigger(el).focus();
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{End}');
    await expect.element(trigger(el)).toHaveAttribute('aria-expanded', 'true');
    document.querySelector<HTMLElement>('#after')?.focus();

    await expect.element(trigger(el)).toHaveAttribute('aria-expanded', 'false');
    expect(valueText(el)).toBe('Spain');
    expect(events).toHaveLength(0);
  });

  it('S1 an option past the edge of a container that clips its overflow can still be chosen', async () => {
    const el = await mountSelect();
    // A card-like container exactly as tall as the closed select: the open
    // list hangs past its edge, where a clipped list paints nothing.
    const clip = document.createElement('div');
    clip.style.overflow = 'hidden';
    clip.style.blockSize = `${String(el.getBoundingClientRect().height)}px`;
    el.before(clip);
    clip.append(el);
    await new Promise((resolve) => requestAnimationFrame(resolve));
    trigger(el).click();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await new Promise((resolve) => requestAnimationFrame(resolve));

    const portugal = rowAt(el, 2);
    const box = portugal.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    expect(y).toBeGreaterThan(clip.getBoundingClientRect().bottom);
    const hit = el.shadowRoot?.elementFromPoint(x, y);
    expect(hit === portugal || (hit instanceof Node && portugal.contains(hit))).toBe(true);

    (hit as HTMLElement).click();
    expect(el.value).toBe('pt');
    await expect.poll(() => valueText(el)).toBe('Portugal');
  });

  it('S8 S10 in a viewport too short for the whole list, the open list stays on screen and its last option can be chosen', async () => {
    await page.viewport(320, 256);
    try {
      const many = Array.from(
        { length: 12 },
        (_, index) => `<ki-option value="v${String(index)}">Option ${String(index)}</ki-option>`,
      ).join('');
      const el = await mountSelect('', many);
      // Near the bottom edge: the room below cannot hold the list, and the
      // list no longer lengthens the page to make room.
      const dock = document.createElement('div');
      dock.style.cssText = 'position: fixed; inset-block-end: 8px; inset-inline-start: 8px';
      el.before(dock);
      dock.append(el);
      await new Promise((resolve) => requestAnimationFrame(resolve));

      trigger(el).focus();
      await userEvent.keyboard('{End}');
      const listbox = el.shadowRoot?.querySelector('[part="listbox"]');
      if (!(listbox instanceof HTMLElement)) {
        throw new Error('missing listbox');
      }
      const last = rowAt(el, 11);
      // Its centre is what the pointer would hit: the list and the scroll
      // that brings the last option into view settle over a few frames.
      await expect
        .poll(() => {
          const box = last.getBoundingClientRect();
          const hit = el.shadowRoot?.elementFromPoint(
            box.left + box.width / 2,
            box.top + box.height / 2,
          );
          return hit === last || (hit instanceof Node && last.contains(hit));
        })
        .toBe(true);

      // Read once the panel has eased in: until then a transform offsets it.
      await expect
        .poll(() => {
          const list = listbox.getBoundingClientRect();
          const control = trigger(el).getBoundingClientRect();
          return {
            onScreen: list.top >= 0 && list.bottom <= window.innerHeight,
            clearOfTrigger: list.bottom <= control.top || list.top >= control.bottom,
          };
        })
        .toEqual({ onScreen: true, clearOfTrigger: true });

      await userEvent.keyboard('{Enter}');
      expect(el.value).toBe('v11');
    } finally {
      await page.viewport(414, 896);
    }
  });

  it.each(['scroll pane', 'viewport edge'])(
    'S32 positions the top-layer list without CSS anchors at a %s',
    async (location) => {
      await page.viewport(480, 520);
      const supports = vi.spyOn(CSS, 'supports').mockReturnValue(false);
      try {
        const el = await mountSelect('style="--ki-select-listbox-offset: 0.75rem"');
        const control = trigger(el);
        const listbox = el.shadowRoot?.querySelector<HTMLElement>('[part="listbox"]');
        if (!listbox) throw new Error('missing listbox');
        // Disable CSS placement on anchor-capable test engines as well.
        listbox.style.setProperty('position-anchor', 'auto');
        listbox.style.setProperty('position-area', 'none');

        const pane = document.createElement('div');
        const above = location === 'viewport edge';
        pane.style.cssText = `position: fixed; inset-inline-start: 96px; inline-size: 192px;
          ${above ? 'inset-block-end: 8px' : 'inset-block-start: 112px; block-size: 112px'};
          overflow: auto`;
        el.before(pane);
        pane.append(el);
        if (!above) {
          const spacer = document.createElement('div');
          spacer.style.blockSize = '80px';
          el.before(spacer);
          el.after(spacer.cloneNode());
          pane.scrollTop = 64;
        }

        control.focus({ preventScroll: true });
        await userEvent.keyboard('{ArrowDown}');
        await expect.poll(() => control.getAttribute('aria-expanded')).toBe('true');
        await userEvent.keyboard('{ArrowDown}');
        const gap = 0.75 * Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
        const checkPlacement = () =>
          expect
            .poll(() => {
              const anchor = control.getBoundingClientRect();
              const popup = listbox.getBoundingClientRect();
              return {
                topLayer: listbox.matches(':popover-open'),
                start: Math.abs(popup.left - anchor.left) < 1,
                width: Math.abs(popup.width - anchor.width) < 1,
                gap:
                  Math.abs((above ? anchor.top - popup.bottom : popup.top - anchor.bottom) - gap) <
                  1,
                onScreen: popup.top >= 0 && popup.bottom <= window.innerHeight,
              };
            })
            .toEqual({ topLayer: true, start: true, width: true, gap: true, onScreen: true });

        await checkPlacement();
        if (!above) {
          const oldTop = listbox.getBoundingClientRect().top;
          pane.scrollTop += 32;
          await expect
            .poll(() => Math.abs(listbox.getBoundingClientRect().top - oldTop + 32))
            .toBeLessThan(1);
          await checkPlacement();
          const last = rowAt(el, 2);
          const box = last.getBoundingClientRect();
          expect(box.bottom).toBeGreaterThan(pane.getBoundingClientRect().bottom);
          const hit = el.shadowRoot?.elementFromPoint(
            box.left + box.width / 2,
            box.top + box.height / 2,
          );
          expect(hit).toBe(last);
        }
        await userEvent.keyboard('{Enter}');
        await expect.poll(() => valueText(el)).toBe('France');
        expect(el.value).toBe('fr');
        expect(listbox.matches(':popover-open')).toBe(false);
      } finally {
        supports.mockRestore();
        cleanup();
        await page.viewport(414, 896);
      }
    },
  );

  it('S32 keeps a wide managed list inside the scrollbar edges', async () => {
    await page.viewport(500, 520);
    const root = document.documentElement;
    const scrollbar = document.createElement('style');
    scrollbar.textContent = `:root { overflow: scroll; scrollbar-gutter: stable }
      :root::-webkit-scrollbar { width: 15px; height: 15px }`;
    document.head.append(scrollbar);
    // Overlay-scrollbar environments can expose the whole viewport. Model a
    // classic gutter on those engines so the placement assertion still runs.
    const width = root.clientWidth < window.innerWidth ? root.clientWidth : window.innerWidth - 15;
    const height =
      root.clientHeight < window.innerHeight ? root.clientHeight : window.innerHeight - 15;
    const scrollbarWidth = vi.spyOn(root, 'clientWidth', 'get').mockReturnValue(width);
    const scrollbarHeight = vi.spyOn(root, 'clientHeight', 'get').mockReturnValue(height);
    const supports = vi.spyOn(CSS, 'supports').mockReturnValue(false);
    try {
      const options = Array.from(
        { length: 28 },
        (_, index) => `<ki-option>Country ${String(index)}</ki-option>`,
      ).join('');
      const el = await mountSelect(
        `style="position:fixed;left:${String(width - 80)}px;top:48px;inline-size:70px;--ki-select-listbox-max-block-size:100vh;--ki-select-listbox-offset:8px"`,
        options,
      );
      const control = trigger(el);
      const panel = el.shadowRoot?.querySelector<HTMLElement>('[part="listbox"]');
      if (!panel) throw new Error('missing listbox');
      panel.style.minInlineSize = '180px';
      control.click();
      await expect.poll(() => panel.matches(':popover-open')).toBe(true);
      const anchor = control.getBoundingClientRect();
      const box = panel.getBoundingClientRect();
      expect(box.width).toBeGreaterThan(anchor.width);
      expect(box.right).toBeCloseTo(width);
      expect(box.bottom).toBeLessThanOrEqual(height + 0.5);
      expect(Number.parseFloat(getComputedStyle(panel).maxBlockSize)).toBeCloseTo(
        height - anchor.bottom - 8,
      );
    } finally {
      supports.mockRestore();
      scrollbarHeight.mockRestore();
      scrollbarWidth.mockRestore();
      scrollbar.remove();
      cleanup();
      await page.viewport(414, 896);
    }
  });

  it('S32 bounds the open managed list after the trigger scrolls above the viewport', async () => {
    await page.viewport(320, 180);
    const supports = vi.spyOn(CSS, 'supports').mockReturnValue(false);
    try {
      const options = Array.from(
        { length: 28 },
        (_, index) => `<ki-option>Country ${String(index)}</ki-option>`,
      ).join('');
      const el = await mountSelect(
        'style="--ki-select-listbox-max-block-size:400px;--ki-select-listbox-offset:8px"',
        options,
      );
      const pane = document.createElement('div');
      pane.style.cssText =
        'position:fixed;inset-block-start:12px;inset-inline-start:8px;inline-size:170px;block-size:100px;overflow:auto';
      const spacer = document.createElement('div');
      spacer.style.blockSize = '500px';
      el.before(pane);
      pane.append(el, spacer);
      const control = trigger(el);
      const panel = el.shadowRoot?.querySelector<HTMLElement>('[part="listbox"]');
      if (!panel) throw new Error('missing listbox');
      control.click();
      await expect.poll(() => panel.matches(':popover-open')).toBe(true);
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const initialLimit = getComputedStyle(panel).maxBlockSize;

      pane.scrollTop = 240;
      await expect.poll(() => control.getBoundingClientRect().bottom).toBeLessThan(0);
      await expect.poll(() => getComputedStyle(panel).maxBlockSize).not.toBe(initialLimit);
      const { clientHeight, clientWidth } = document.documentElement;
      await expect
        .poll(() => panel.getBoundingClientRect().bottom)
        .toBeLessThanOrEqual(clientHeight + 0.5);
      const box = panel.getBoundingClientRect();
      expect(box.top).toBeGreaterThanOrEqual(-0.5);
      expect(box.left).toBeGreaterThanOrEqual(-0.5);
      expect(box.right).toBeLessThanOrEqual(clientWidth + 0.5);
      expect(box.height).toBeGreaterThan(0);
      expect(panel.matches(':popover-open')).toBe(true);
      expect(control.getAttribute('aria-expanded')).toBe('true');
    } finally {
      supports.mockRestore();
      cleanup();
      await page.viewport(414, 896);
    }
  });

  it('S32 wraps an unbroken option inside a narrow managed list', async () => {
    await page.viewport(320, 520);
    const supports = vi.spyOn(CSS, 'supports').mockReturnValue(false);
    try {
      const word = 'France'.repeat(16);
      const el = await mountSelect(
        'style="position:fixed;inset-inline-end:8px;inset-block-start:48px;inline-size:120px"',
        `<ki-option value="fr">${word}</ki-option>`,
      );
      const panel = el.shadowRoot?.querySelector<HTMLElement>('[part="listbox"]');
      if (!panel) throw new Error('missing listbox');
      trigger(el).click();
      await expect.poll(() => panel.matches(':popover-open')).toBe(true);

      const box = panel.getBoundingClientRect();
      expect(box.left).toBeGreaterThanOrEqual(-0.5);
      expect(box.right).toBeLessThanOrEqual(document.documentElement.clientWidth + 0.5);
      const label = rowAt(el, 0).querySelector('span');
      if (!label) throw new Error('missing option label');
      expect(label.textContent).toBe(word);
      const text = document.createRange();
      text.selectNodeContents(label);
      const lines = [...text.getClientRects()];
      expect(lines.length).toBeGreaterThan(1);
      for (const line of lines) {
        expect(line.left).toBeGreaterThanOrEqual(box.left - 0.5);
        expect(line.right).toBeLessThanOrEqual(box.right + 0.5);
      }
    } finally {
      supports.mockRestore();
      cleanup();
      await page.viewport(414, 896);
    }
  });

  it('S17 S32 repositions the open managed list when the gap or direction changes', async () => {
    const supports = vi.spyOn(CSS, 'supports').mockReturnValue(false);
    try {
      const el = await mountSelect(
        'style="position:fixed;left:100px;top:56px;inline-size:90px;--ki-select-listbox-offset:8px"',
      );
      const control = trigger(el);
      const panel = el.shadowRoot?.querySelector<HTMLElement>('[part="listbox"]');
      if (!panel) throw new Error('missing listbox');
      panel.style.minInlineSize = '170px';
      control.click();
      await expect.poll(() => panel.matches(':popover-open')).toBe(true);
      const anchor = control.getBoundingClientRect();
      const box = panel.getBoundingClientRect();
      expect(box.left).toBeCloseTo(anchor.left);
      expect(box.top - anchor.bottom).toBeCloseTo(8);
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

      el.style.setProperty('--ki-select-listbox-offset', '24px');
      await expect.poll(() => panel.getBoundingClientRect().top - anchor.bottom).toBeCloseTo(24);
      el.dir = 'rtl';
      await expect.poll(() => panel.getBoundingClientRect().right).toBeCloseTo(anchor.right);
      expect(control.getBoundingClientRect().toJSON()).toEqual(anchor.toJSON());
      expect(panel.getBoundingClientRect().width).toBeCloseTo(box.width);
      expect(panel.getBoundingClientRect().height).toBeCloseTo(box.height);
    } finally {
      supports.mockRestore();
      cleanup();
    }
  });

  it('S32 flips an open managed list after a sibling expands without scrolling', async () => {
    await page.viewport(480, 520);
    const supports = vi.spyOn(CSS, 'supports').mockReturnValue(false);
    try {
      const el = await mountSelect('value="es"');
      const control = trigger(el);
      const popup = el.shadowRoot?.querySelector<HTMLElement>('[part="listbox"]');
      if (!popup) throw new Error('missing listbox');
      popup.style.setProperty('position-anchor', 'auto');
      popup.style.setProperty('position-area', 'none');
      const pane = document.createElement('section');
      pane.style.cssText = 'position:fixed;inset:24px 96px 0;overflow:hidden';
      const banner = document.createElement('div');
      banner.style.blockSize = '24px';
      el.before(pane);
      pane.append(banner, el);

      control.focus({ preventScroll: true });
      await userEvent.keyboard('{ArrowDown}');
      await expect.poll(() => control.getAttribute('aria-expanded')).toBe('true');
      await userEvent.keyboard('{ArrowDown}');
      const initial = control.getBoundingClientRect();
      await expect.poll(() => popup.getBoundingClientRect().top).toBeGreaterThan(initial.bottom);
      // Let the initial size observation finish before the position-only shift.
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const shift = window.innerHeight - initial.bottom - 12;
      banner.style.blockSize = `${String(24 + shift)}px`;
      const moved = control.getBoundingClientRect();
      expect(moved.top - initial.top).toBeCloseTo(shift);
      expect(moved.width).toBe(initial.width);
      expect(moved.height).toBe(initial.height);
      expect(pane.scrollTop).toBe(0);

      await expect
        .poll(() => {
          const box = popup.getBoundingClientRect();
          return popup.matches(':popover-open') && box.bottom < moved.top && box.top >= 0;
        })
        .toBe(true);
      await userEvent.keyboard('{Enter}');
      expect(el.value).toBe('fr');
    } finally {
      supports.mockRestore();
      cleanup();
      await page.viewport(414, 896);
    }
  });

  it('S32 matches the visual width and gap of a scaled trigger in a managed list', async () => {
    const supports = vi.spyOn(CSS, 'supports').mockReturnValue(false);
    try {
      const el = await mountSelect(
        'style="position:fixed;inset:100px auto auto 90px;inline-size:160px"',
      );
      const control = trigger(el);
      const popup = el.shadowRoot?.querySelector<HTMLElement>('[part="listbox"]');
      if (!popup) throw new Error('missing listbox');

      control.focus({ preventScroll: true });
      await userEvent.keyboard('{ArrowDown}');
      await expect.poll(() => control.getAttribute('aria-expanded')).toBe('true');
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const initial = control.getBoundingClientRect();
      const gap = popup.getBoundingClientRect().top - initial.bottom;
      expect(gap).toBeGreaterThan(0);

      // The pressed trigger animates its transform; jump straight to the scale.
      control.style.transition = 'none';
      control.style.transformOrigin = 'left top';
      control.style.transform = 'scaleX(1.12)';
      const scaled = control.getBoundingClientRect();
      expect(scaled.x).toBe(initial.x);
      expect(scaled.y).toBe(initial.y);
      expect(scaled.width).toBeCloseTo(initial.width * 1.12, 1);
      expect(control.offsetWidth).toBeCloseTo(initial.width, 0);

      await expect
        .poll(() => {
          const placed = popup.getBoundingClientRect();
          return Math.max(
            Math.abs(placed.width - scaled.width),
            Math.abs(placed.top - scaled.bottom - gap),
          );
        })
        .toBeLessThan(1);
    } finally {
      supports.mockRestore();
      cleanup();
    }
  });

  it.each([
    'immediately',
    'during a transition',
    'during a scripted animation',
    'during a sibling animation',
  ])('S32 follows a clipped trigger moving %s at the same visible ratio', async (motion) => {
    const supports = vi.spyOn(CSS, 'supports').mockReturnValue(false);
    try {
      const el = await mountSelect('value="es"');
      const control = trigger(el);
      const popup = el.shadowRoot?.querySelector<HTMLElement>('[part="listbox"]');
      if (!popup) throw new Error('missing listbox');
      const pane = document.createElement('section');
      pane.style.cssText =
        'position:fixed;inset-block-start:112px;inset-inline-start:120px;inline-size:70px;block-size:120px;overflow:clip';
      const row = document.createElement('div');
      row.style.cssText =
        'display:flex;inline-size:max-content;position:relative;inset-inline-start:-40px';
      const sibling = document.createElement('div');
      sibling.style.cssText = 'flex:none;inline-size:20px';
      el.style.cssText =
        'flex:none;min-inline-size:0;inline-size:100px;position:relative;inset-inline-start:0px';
      el.before(pane);
      row.append(sibling, el);
      pane.append(row);

      const visibleRatio = () => {
        const anchor = control.getBoundingClientRect();
        const clip = pane.getBoundingClientRect();
        return (
          (Math.min(anchor.right, clip.right) - Math.max(anchor.left, clip.left)) / anchor.width
        );
      };
      control.focus({ preventScroll: true });
      await userEvent.keyboard('{ArrowDown}');
      await expect.poll(() => control.getAttribute('aria-expanded')).toBe('true');
      await userEvent.keyboard('{ArrowDown}');
      const initial = control.getBoundingClientRect();
      expect(visibleRatio()).toBeCloseTo(0.7);
      await expect
        .poll(() => Math.abs(popup.getBoundingClientRect().left - initial.left))
        .toBeLessThan(1);
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

      const duration = 10_000;
      let animation: Animation | undefined;
      if (motion === 'during a sibling animation') {
        animation = sibling.animate(
          { inlineSize: ['20px', '32px'] },
          { duration, fill: 'forwards' },
        );
      } else if (motion === 'during a scripted animation') {
        animation = el.animate(
          { transform: ['translateX(0px)', 'translateX(12px)'] },
          { duration, fill: 'forwards' },
        );
      } else if (motion === 'during a transition') {
        expect(getComputedStyle(el).insetInlineStart).toBe('0px');
        let started = false;
        el.addEventListener('transitionstart', (event) => {
          if (event.target === el) started = true;
        });
        el.style.transition = `inset-inline-start ${String(duration)}ms linear`;
        el.style.insetInlineStart = '12px';
        await expect.poll(() => started).toBe(true);
        [animation] = el.getAnimations();
      } else {
        el.style.insetInlineStart = '12px';
      }
      if (motion !== 'immediately') {
        if (!animation) throw new Error('missing clipped trigger animation');
        animation.pause();
        await animation.ready;
        animation.currentTime = duration / 2;
        expect(control.getBoundingClientRect().left - initial.left).toBeCloseTo(6);
        expect(visibleRatio()).toBeCloseTo(0.7);
        await expect
          .poll(() => Math.abs(popup.getBoundingClientRect().left - initial.left - 6))
          .toBeLessThan(1);
        animation.finish();
        await animation.finished;
      }
      const moved = control.getBoundingClientRect();
      expect(moved.left - initial.left).toBeCloseTo(12);
      expect(moved.top).toBe(initial.top);
      expect(visibleRatio()).toBeCloseTo(0.7);
      expect(pane.scrollLeft).toBe(0);
      await expect
        .poll(() => Math.abs(popup.getBoundingClientRect().left - moved.left))
        .toBeLessThan(1);
      await userEvent.keyboard('{Enter}');
      expect(el.value).toBe('fr');
    } finally {
      supports.mockRestore();
      cleanup();
    }
  });

  it('S11 S12 exposes combobox and listbox roles in the real accessibility path', async () => {
    const el = await mountSelect('value="fr"');

    await expect.element(page.getByRole('combobox', { name: 'Country' })).toBeVisible();
    trigger(el).click();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await expect.element(page.getByRole('listbox', { name: 'Country' })).toBeVisible();
    expect(rows(el)[1]?.getAttribute('aria-selected')).toBe('true');
  });

  it('S11 S12 has zero axe violations inside main across closed, open, and disabled states', async () => {
    const el = await mountSelect();
    await expectAccessible(main());

    trigger(el).click();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await expectAccessible(main());

    await mountSelect('disabled');
    await expectAccessible(main());
  });

  it('S33 exposes localized option text and keeps its metadata on the committed value', async () => {
    const root = document.documentElement;
    const oldLanguage = root.lang;
    root.lang = 'es';
    try {
      const el = await mountSelect(
        '',
        '<ki-option value="all" lang="en" dir="ltr">All countries</ki-option>' +
          '<ki-option value="other" lang="ar" dir="auto">العربية / Spanish</ki-option>',
      );
      el.setAttribute('label', 'País');
      trigger(el).focus();
      await userEvent.keyboard('{ArrowDown}');
      await expect
        .poll(() => browserCommands.ariaSnapshot('ki-select'))
        .toContain('option "All countries"');
      const option = rowAt(el, 0);
      const mixed = rowAt(el, 1);
      const mixedText = mixed.querySelector('span');
      if (!mixedText) throw new Error('missing mixed-direction label');
      expect(option.lang).toBe('en');
      expect(option.querySelector('span')?.dir).toBe('ltr');
      expect(mixed.getAttribute('lang')).toBe('ar');
      expect(mixedText.dir).toBe('auto');
      expect(getComputedStyle(mixedText).direction).toBe('rtl');

      const axTree = () =>
        browserCommands.accessibilityTree(['País', 'All countries', 'العربية / Spanish']);
      const optionTree = await axTree();
      expect(optionTree !== null).toBe(navigator.userAgent.includes('Chrome/'));
      if (optionTree) {
        const active = async () => activeSelectOption((await axTree()) ?? []);
        await expect.poll(active).toMatchObject({ name: 'All countries', domLanguage: 'en' });
        expect([null, 'en']).toContain((await active())?.language);

        // A visible English option can remain in Blink while the control
        // loses its active-descendant relation.
        const button = trigger(el);
        button.removeAttribute('aria-activedescendant');
        await expect
          .poll(async () => {
            const tree = (await axTree()) ?? [];
            return {
              englishOption: tree.some(
                ({ role, name }) => role === 'option' && name === 'All countries',
              ),
              active: activeSelectOption(tree)?.name,
            };
          })
          .toEqual({ englishOption: true, active: undefined });
        button.setAttribute('aria-activedescendant', option.id);
        await expect.poll(active).toMatchObject({ name: 'All countries', domLanguage: 'en' });

        option.removeAttribute('lang');
        await expect.poll(active).toMatchObject({ name: 'All countries', domLanguage: 'es' });
        option.lang = 'en';
        await userEvent.keyboard('{ArrowDown}');
        await expect.poll(active).toMatchObject({ name: 'العربية / Spanish', domLanguage: 'ar' });
        await userEvent.keyboard('{ArrowUp}');
        await expect.poll(active).toMatchObject({ name: 'All countries', domLanguage: 'en' });
      }

      const other = el.querySelector('ki-option[value="other"]');
      other?.setAttribute('lang', '');
      await expect.element(mixed).toHaveAttribute('lang', '');

      await userEvent.keyboard('{Enter}');
      await expect.poll(() => valueText(el)).toBe('All countries');
      expect(await browserCommands.ariaSnapshot('ki-select')).toContain('combobox "País"');
      const label = el.shadowRoot?.querySelector('[part="value"]');
      expect(label?.getAttribute('lang')).toBe('en');
      expect(label?.getAttribute('dir')).toBe('ltr');
      expect(trigger(el).hasAttribute('lang')).toBe(false);

      const fieldTree = await browserCommands.accessibilityTree(['País', 'All countries']);
      expect(fieldTree !== null).toBe(optionTree !== null);
      const committedField = (tree: readonly SelectAxNode[]) =>
        tree.find(({ role, name, focused }) => role === 'combobox' && name === 'País' && focused);
      const committedText = (tree: readonly SelectAxNode[]) => {
        const field = committedField(tree);
        return field?.nodeId === undefined
          ? undefined
          : tree.find(
              ({ role, name, ancestors }) =>
                role === 'StaticText' &&
                name === 'All countries' &&
                ancestors?.includes(field.nodeId ?? ''),
            );
      };
      if (fieldTree) {
        expect(committedField(fieldTree)).toMatchObject({
          domLanguage: 'es',
          value: 'All countries',
        });
        expect(committedText(fieldTree)?.domLanguage).toBe('en');
      } else {
        console.info(
          'S33 language evidence uses DOM metadata and role/name snapshots on this engine',
        );
      }

      const authored = el.querySelector('ki-option[value="all"]');
      if (!authored || !label) throw new Error('missing selected label');
      authored.setAttribute('lang', 'ar');
      authored.setAttribute('dir', 'rtl');
      await expect.poll(() => label.getAttribute('lang')).toBe('ar');
      expect(getComputedStyle(label).direction).toBe('rtl');
      expect(rowAt(el, 0).lang).toBe('ar');
      authored.removeAttribute('lang');
      authored.removeAttribute('dir');
      await expect.poll(() => label.hasAttribute('lang')).toBe(false);
      expect(label.hasAttribute('dir')).toBe(false);
      expect(getComputedStyle(label).direction).toBe('ltr');
      expect(rowAt(el, 0).hasAttribute('lang')).toBe(false);
      expect(rowAt(el, 0).querySelector('span')?.hasAttribute('dir')).toBe(false);
      expect(el.value).toBe('all');
      if (fieldTree) {
        expect(committedText((await axTree()) ?? [])?.domLanguage).toBe('es');
        const blink = await browserCommands.inspectCommittedSelectLanguage(tokensCss);
        expect(blink, JSON.stringify(blink)).toMatchObject({
          focused: true,
          stillFocused: true,
          optionLanguage: 'en',
          inheritedOptionLanguage: 'es',
          committedLanguage: 'en',
          inheritedLanguage: 'es',
          unrelatedText: true,
        });
      }
    } finally {
      if (oldLanguage) root.lang = oldLanguage;
      else root.removeAttribute('lang');
      cleanup();
    }
  }, 45_000);

  it('S33 keeps the selected mark at the trailing edge of an RTL list with LTR text', async () => {
    const el = await mountSelect(
      'dir="rtl" value="en"',
      '<ki-option value="en" lang="en" dir="ltr">UK</ki-option>',
    );
    trigger(el).focus();
    await userEvent.keyboard('{ArrowDown}');

    const row = rowAt(el, 0);
    await expect.element(row).toBeVisible();
    expect(row.getAttribute('aria-selected')).toBe('true');
    expect(getComputedStyle(row).direction).toBe('rtl');
    const text = row.querySelector('span');
    if (!text) throw new Error('missing directional option text');
    expect(getComputedStyle(text).direction).toBe('ltr');
    const mark = getComputedStyle(row, '::after');
    expect(mark.content).toBe('""');
    expect(Number.parseFloat(mark.inlineSize)).toBeGreaterThan(0);

    // The label and generated mark are the two flex items. In an RTL row
    // the label is at the right and the generated mark is at the left.
    const rowBounds = row.getBoundingClientRect();
    const labelBounds = text.getBoundingClientRect();
    expect(rowBounds.right - labelBounds.right).toBeCloseTo(
      Number.parseFloat(getComputedStyle(row).paddingInlineStart),
      0,
    );
    expect(labelBounds.left - rowBounds.left).toBeGreaterThan(
      Number.parseFloat(getComputedStyle(row).paddingInlineEnd) +
        Number.parseFloat(mark.inlineSize),
    );
  });

  it('S7 S8 S33 keeps the active option through a localization update', async () => {
    const el = await mountSelect(
      '',
      '<ki-option value="">All</ki-option><ki-option value="fr">France</ki-option>',
    );
    const control = trigger(el);
    control.focus();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    const france = rowAt(el, 1);
    await expect.element(control).toHaveAttribute('aria-activedescendant', france.id);

    const all = el.querySelector('ki-option[value=""]');
    if (!all) throw new Error('missing All option');
    all.setAttribute('lang', 'en');
    await expect.poll(() => rowAt(el, 0).lang).toBe('en');
    await expect.element(control).toHaveAttribute('aria-activedescendant', france.id);
    await userEvent.keyboard('{Enter}');
    expect(el.value).toBe('fr');
  });

  it('S1 S7 S8 S12 S25 exposes the same active option that Enter commits after insertion', async () => {
    const { el, form } = await mountForm('value="es"');
    const control = trigger(el);
    control.focus();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await expect.element(control).toHaveAttribute('aria-activedescendant', rowAt(el, 1).id);
    const france = rowAt(el, 1);
    expect(france.textContent).toBe('France');

    el.prepend(propertyOption('it', 'Italy'));
    el.value = 'es';
    const activeId = control.getAttribute('aria-activedescendant');
    const active = el.shadowRoot?.getElementById(activeId ?? '');
    expect(active).toBe(france);
    expect(active?.textContent).toBe('France');
    control.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(new FormData(form).get('country')).toBe('fr');
    await expect.poll(() => valueText(el)).toBe('France');
    expect(rowAt(el, 2)).toBe(france);
  });

  it('S6 S7 opens from keyboard with aria-activedescendant in the same shadow scope', async () => {
    const el = await mountSelect('value="fr"');

    trigger(el).focus();
    await userEvent.keyboard('{ArrowDown}');
    await new Promise((resolve) => requestAnimationFrame(resolve));

    const activeId = trigger(el).getAttribute('aria-activedescendant');
    expect(trigger(el).getAttribute('aria-expanded')).toBe('true');
    expect(activeId).toBe(rows(el)[1]?.id);
    expect(el.shadowRoot?.getElementById(activeId ?? '')).toBe(rows(el)[1]);
  });

  it.each(['Alt', 'Control', 'Meta'])(
    'S7 leaves Arrow Down held with %s to the browser and stays closed',
    async (modifier) => {
      const el = await mountSelect('value="fr"');

      trigger(el).focus();
      await userEvent.keyboard(`{${modifier}>}{ArrowDown}{/${modifier}}`);
      await new Promise((resolve) => requestAnimationFrame(resolve));

      expect(trigger(el).getAttribute('aria-expanded')).toBe('false');
      expect(el.value).toBe('fr');
    },
  );

  it('S8 S9 S10 S21 S22 S23 implements the approved keyboard path', async () => {
    const el = await mountSelect(
      '',
      `<ki-option value="es">Spain</ki-option><ki-option value="fr" disabled>France</ki-option><ki-option value="pt">Portugal</ki-option>`,
    );
    const events: string[] = [];
    el.addEventListener('change', () => events.push('change'));
    const firstId = rows(el)[0]?.id ?? '';
    const lastId = rows(el)[2]?.id ?? '';

    trigger(el).focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(trigger(el)).toHaveAttribute('aria-activedescendant', firstId);
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(trigger(el)).toHaveAttribute('aria-activedescendant', lastId);
    await userEvent.keyboard('{Home}');
    await expect.element(trigger(el)).toHaveAttribute('aria-activedescendant', firstId);
    await userEvent.keyboard('{End}');
    await expect.element(trigger(el)).toHaveAttribute('aria-activedescendant', lastId);
    await userEvent.keyboard('{Enter}');
    expect(el.value).toBe('pt');
    expect(events).toEqual(['change']);

    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{Home}');
    await userEvent.keyboard('{Escape}');
    expect(el.value).toBe('pt');
    expect(events).toEqual(['change']);

    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{Home}');
    await userEvent.keyboard('{Tab}');
    expect(el.value).toBe('es');
    expect(events).toEqual(['change', 'change']);
    expect(document.activeElement?.id).toBe('after');
    expect(trigger(el).getAttribute('aria-expanded')).toBe('false');

    // Tab on the already selected option reports no change.
    trigger(el).focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(trigger(el)).toHaveAttribute('aria-activedescendant', firstId);
    await userEvent.keyboard('{Tab}');
    expect(events).toEqual(['change', 'change']);

    const unselected = await mountSelect();
    trigger(unselected).focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect
      .element(trigger(unselected))
      .toHaveAttribute('aria-activedescendant', rows(unselected)[0]?.id ?? '');
    await userEvent.keyboard('f');
    expect(unselected.value).toBe('');
  });

  it('S8 publishes the collapsed state and the new submitted value before input and change', async () => {
    const { el, form } = await mountForm('value="es"');
    const button = trigger(el);
    const listbox = el.shadowRoot?.querySelector('[role="listbox"]');
    const events: unknown[] = [];
    const capture = (event: Event): void => {
      events.push({
        type: event.type,
        open: listbox?.matches(':popover-open'),
        expanded: button.getAttribute('aria-expanded'),
        active: button.getAttribute('aria-activedescendant'),
        value: el.value,
        submitted: new FormData(form).get('country'),
      });
    };
    el.addEventListener('input', capture);
    el.addEventListener('change', capture);

    button.focus();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await expect.element(button).toHaveAttribute('aria-activedescendant', rowAt(el, 1).id);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    await expect.poll(() => listbox?.matches(':popover-open')).toBe(true);
    await userEvent.keyboard('{Enter}');

    const committed = {
      open: false,
      expanded: 'false',
      active: null,
      value: 'fr',
      submitted: 'fr',
    };
    expect(events).toEqual([
      { type: 'input', ...committed },
      { type: 'change', ...committed },
    ]);
  });

  it('S8 S14 S15 preserves the same declarative error reissued after a deferred reset', async () => {
    const { el, form } = await mountForm('value="es"');
    const events: [string, FormDataEntryValue | null][] = [];
    el.addEventListener('input', () => {
      events.push(['input', new FormData(form).get('country')]);
      el.setAttribute('custom-error', 'Rejected');
      form.reset();
      el.removeAttribute('custom-error');
      el.setAttribute('custom-error', 'Rejected');
    });
    el.addEventListener('change', () => events.push(['change', new FormData(form).get('country')]));

    trigger(el).focus();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await expect.element(trigger(el)).toHaveAttribute('aria-activedescendant', rowAt(el, 1).id);
    await userEvent.keyboard('{Enter}');

    expect(events).toEqual([
      ['input', 'fr'],
      ['change', 'fr'],
    ]);
    await expect.poll(() => valueText(el)).toBe('Spain');
    expect(new FormData(form).get('country')).toBe('es');
    expect(form.checkValidity()).toBe(false);
    expect(el.validationMessage).toBe('Rejected');
  });

  it('S7 S9 S12 updates disclosure immediately on toggle, Escape, and outside dismissal', async () => {
    const el = await mountSelect('value="fr"');
    const button = trigger(el);
    const popup = el.shadowRoot?.querySelector('[role="listbox"]');
    const expectCollapsed = () => {
      expect(popup?.matches(':popover-open')).toBe(false);
      expect(button.getAttribute('aria-expanded')).toBe('false');
      expect(button.hasAttribute('aria-activedescendant')).toBe(false);
    };
    const expectExpanded = () => {
      expect(popup?.matches(':popover-open')).toBe(true);
      expect(button.getAttribute('aria-expanded')).toBe('true');
      expect(button.getAttribute('aria-activedescendant')).toBe(rowAt(el, 1).id);
    };

    button.click();
    await expect.element(button).toHaveAttribute('aria-expanded', 'true');
    expectExpanded();
    button.click();
    expectCollapsed();
    button.click();
    expectExpanded();
    button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expectCollapsed();
    button.click();
    expectExpanded();
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    expectCollapsed();
    expect(el.value).toBe('fr');
  });

  it('S1 S8 restores focus before dispatch and preserves focus moved by a change listener', async () => {
    const { el, form } = await mountForm('value="es"');
    const button = trigger(el);
    const popup = el.shadowRoot?.querySelector('[role="listbox"]');
    const next = document.createElement('input');
    form.append(next);
    const seen: [string, boolean, boolean | undefined, FormDataEntryValue | null][] = [];
    const capture = (event: Event) => {
      seen.push([
        event.type,
        el.shadowRoot?.activeElement === button,
        popup?.matches(':popover-open'),
        new FormData(form).get('country'),
      ]);
    };
    el.addEventListener('input', capture);
    el.addEventListener('change', (event) => {
      capture(event);
      next.focus();
    });
    button.click();
    await expect.element(button).toHaveAttribute('aria-expanded', 'true');
    rowAt(el, 1).click();

    expect(seen).toEqual([
      ['input', true, false, 'fr'],
      ['change', true, false, 'fr'],
    ]);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(next);
    expect(el.value).toBe('fr');
  });

  it('S8 restores the active option when a change listener reopens the list in the same task', async () => {
    const { el, form } = await mountForm('value="es"');
    const button = trigger(el);
    const listbox = el.shadowRoot?.querySelector('[role="listbox"]');
    const beforeReopen: [boolean | undefined, FormDataEntryValue | null][] = [];
    el.addEventListener(
      'change',
      () => {
        beforeReopen.push([listbox?.matches(':popover-open'), new FormData(form).get('country')]);
        button.click();
      },
      { once: true },
    );

    button.focus();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    const next = rowAt(el, 1);
    await expect.element(button).toHaveAttribute('aria-activedescendant', next.id);
    await userEvent.keyboard('{Enter}');

    expect(beforeReopen).toEqual([[false, 'fr']]);
    await expect.element(button).toHaveAttribute('aria-expanded', 'true');
    expect(listbox?.matches(':popover-open')).toBe(true);
    expect(button.getAttribute('aria-activedescendant')).toBe(next.id);
    expect(next.getAttribute('data-highlighted')).toBe('true');
    expect(el.value).toBe('fr');
  });

  it.each([
    { focusWrites: false, listenerWrites: false, expected: 'fr', label: 'France' },
    { focusWrites: false, listenerWrites: true, expected: 'pt', label: 'Portugal' },
    { focusWrites: true, listenerWrites: false, expected: 'fr', label: 'France' },
  ])(
    'S1 S8 S15 keeps reset and later writes atomic (focus writes: $focusWrites, listener writes: $listenerWrites)',
    async ({ focusWrites, listenerWrites, expected, label }) => {
      const { el, form } = await mountForm('value="fr"');
      const control = trigger(el);
      const seen: [string, string, FormDataEntryValue | null][] = [];
      const record = (stage: string) => {
        seen.push([stage, el.value, new FormData(form).get('country')]);
      };
      control.click();
      await expect.element(control).toHaveAttribute('aria-expanded', 'true');
      expect(el.shadowRoot?.activeElement).not.toBe(control);
      control.addEventListener(
        'focus',
        () => {
          if (focusWrites) el.value = 'pt';
          else form.reset();
          record('focus');
        },
        { once: true },
      );
      el.addEventListener('input', () => {
        if (focusWrites) form.reset();
        record('input');
      });
      el.addEventListener('change', () => {
        if (listenerWrites) el.value = 'pt';
        record('change');
      });

      rowAt(el, 0).click();

      expect(seen).toEqual([
        ['focus', 'es', 'es'],
        ['input', 'es', 'es'],
        ['change', 'es', 'es'],
      ]);
      await expect.poll(() => valueText(el)).toBe(label);
      expect(el.value).toBe(expected);
      expect(new FormData(form).get('country')).toBe(expected);
      expect(seen).toHaveLength(3);
    },
  );

  it('S25 S34 preserves the open list scroll offset on an equal value write', async () => {
    const markup = Array.from(
      { length: 30 },
      (_, index) => `<ki-option value="${String(index)}">Option ${String(index)}</ki-option>`,
    ).join('');
    const { el, form } = await mountForm('value="0"', markup);
    const button = trigger(el);
    const popup = el.shadowRoot?.querySelector<HTMLElement>('[role="listbox"]');
    if (!popup) throw new Error('missing listbox');
    const changed = vi.fn();
    el.addEventListener('input', changed);
    el.addEventListener('change', changed);
    button.click();
    await expect.element(button).toHaveAttribute('aria-expanded', 'true');
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    popup.scrollTop = popup.scrollHeight;
    const offset = popup.scrollTop;
    expect(offset).toBeGreaterThan(0);

    const selectedValue = el.value;
    el.value = selectedValue;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    expect(popup.scrollTop).toBe(offset);
    expect(button.getAttribute('aria-activedescendant')).toBe(rowAt(el, 0).id);
    expect(rowAt(el, 0).getAttribute('aria-selected')).toBe('true');
    expect(new FormData(form).get('country')).toBe('0');
    expect(changed).not.toHaveBeenCalled();
  });

  it.each([
    { overflowAnchor: 'auto', partiallyVisible: false },
    { overflowAnchor: 'none', partiallyVisible: false },
    { overflowAnchor: 'none', partiallyVisible: true },
  ])(
    'S7 S22 S25 S33 preserves metadata-only scrolling and reveals the highlight after insertion (overflow-anchor: $overflowAnchor, partially visible: $partiallyVisible)',
    async ({ overflowAnchor, partiallyVisible }) => {
      const { el, form } = await mountForm('value="es"');
      el.style.setProperty('--ki-select-listbox-max-block-size', '120px');
      const control = trigger(el);
      const popup = el.shadowRoot?.querySelector<HTMLElement>('[role="listbox"]');
      if (!popup) throw new Error('missing listbox');
      popup.style.setProperty('overflow-anchor', overflowAnchor);
      const extra = partiallyVisible
        ? Array.from({ length: 8 }, (_, index) =>
            propertyOption(`trailing-${String(index)}`, `Trailing option ${String(index)}`),
          )
        : [];
      el.append(...extra);
      await expect.poll(() => rows(el).length).toBe(3 + extra.length);
      control.focus();
      await userEvent.keyboard('{ArrowDown}{ArrowDown}');
      const france = rowAt(el, 1);
      const outside = () => {
        const row = france.getBoundingClientRect();
        const top = popup.getBoundingClientRect().top + popup.clientTop;
        return Math.max(top - row.top, row.bottom - top - popup.clientHeight);
      };
      await expect.poll(outside).toBeLessThan(1);
      if (partiallyVisible) {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const bounds = france.getBoundingClientRect();
        const top = popup.getBoundingClientRect().top + popup.clientTop;
        popup.scrollTop += bounds.top - top + bounds.height / 2;
        expect(france.getBoundingClientRect().top).toBeLessThan(top);
        expect(france.getBoundingClientRect().bottom).toBeGreaterThan(top);

        const offset = popup.scrollTop;
        const authored = el.querySelector('ki-option[value="fr"]');
        if (!authored) throw new Error('missing French option');
        authored.setAttribute('lang', 'fr');
        authored.setAttribute('dir', 'ltr');
        await expect.element(france).toHaveAttribute('lang', 'fr');
        expect(france.querySelector('span')?.dir).toBe('ltr');
        expect(popup.scrollTop).toBe(offset);
        expect(control.getAttribute('aria-activedescendant')).toBe(france.id);
      }
      el.prepend(
        ...Array.from({ length: 10 }, (_, index) =>
          propertyOption(`new-${String(index)}`, `New option ${String(index)}`),
        ),
      );
      await expect.poll(() => rows(el).length).toBe(13 + extra.length);
      expect(control.getAttribute('aria-activedescendant')).toBe(france.id);
      await expect.poll(outside).toBeLessThan(1);
      await userEvent.keyboard('{Enter}');
      expect(new FormData(form).get('country')).toBe('fr');
    },
  );

  it('S9 leaves the list open when the host cancels Escape during capture', async () => {
    const el = await mountSelect('value="es"');
    trigger(el).focus();
    await userEvent.keyboard('{ArrowDown}');
    const listbox = el.shadowRoot?.querySelector('[role="listbox"]');
    expect(listbox?.matches(':popover-open')).toBe(true);
    el.addEventListener(
      'keydown',
      (event) => {
        event.preventDefault();
      },
      { capture: true, once: true },
    );

    await userEvent.keyboard('{Escape}');
    expect(listbox?.matches(':popover-open')).toBe(true);

    await expect.element(trigger(el)).toHaveAttribute('aria-expanded', 'true');
    expect(el.value).toBe('es');
  });

  it('S9 Escape dismisses the select before the enclosing Kimen menu', async () => {
    const el = await mountSelect('value="es"');
    const menu = document.createElement('ki-menu');
    const opener = Object.assign(document.createElement('button'), {
      id: 'settings',
      textContent: 'Settings',
    });
    menu.setAttribute('anchor', opener.id);
    const header = document.createElement('div');
    header.slot = 'header';
    const cancelled: boolean[] = [];
    menu.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') cancelled.push(event.defaultPrevented);
    });
    header.append(el);
    menu.append(header);
    main().append(opener, menu);
    await page.getByRole('button', { name: 'Settings' }).click();
    await expect.poll(() => menu.hasAttribute('open')).toBe(true);

    trigger(el).focus();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    const listbox = el.shadowRoot?.querySelector('[role="listbox"]');
    await expect.poll(() => listbox?.matches(':popover-open')).toBe(true);
    await userEvent.keyboard('{Escape}');
    expect(listbox?.matches(':popover-open')).toBe(false);
    expect(el.value).toBe('es');
    expect(cancelled).toEqual([true]);
    expect(menu.hasAttribute('open')).toBe(true);

    await userEvent.keyboard('{Escape}');
    await expect.poll(() => menu.hasAttribute('open')).toBe(false);
  });

  it('S9 dismisses Select, Menu and Dialog one layer per Escape', async () => {
    const el = await mountSelect('value="es"');
    const dialog = document.createElement('ki-dialog');
    dialog.setAttribute('heading', 'Preferences');
    const opener = Object.assign(document.createElement('button'), {
      id: 'preferences-menu',
      textContent: 'Settings',
    });
    const menu = document.createElement('ki-menu');
    menu.setAttribute('anchor', opener.id);
    const header = document.createElement('div');
    header.slot = 'header';
    header.append(el);
    menu.append(header);
    dialog.append(opener, menu);
    main().append(dialog);
    const closed = vi.fn();
    dialog.addEventListener('ki-close', closed);
    dialog.setAttribute('open', '');
    const modalOpen = () => dialog.shadowRoot?.querySelector('dialog')?.matches(':modal');
    await expect.poll(modalOpen).toBe(true);
    await page.getByRole('button', { name: 'Settings' }).click();
    await expect.poll(() => menu.hasAttribute('open')).toBe(true);
    trigger(el).focus();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    const listOpen = () =>
      el.shadowRoot?.querySelector('[role="listbox"]')?.matches(':popover-open');
    await expect.poll(listOpen).toBe(true);

    await userEvent.keyboard('{Escape}');
    expect(listOpen()).toBe(false);
    expect(menu.hasAttribute('open')).toBe(true);
    expect(modalOpen()).toBe(true);
    expect(el.value).toBe('es');
    expect(closed).not.toHaveBeenCalled();

    await userEvent.keyboard('{Escape}');
    await expect.poll(() => menu.hasAttribute('open')).toBe(false);
    expect(modalOpen()).toBe(true);
    expect(closed).not.toHaveBeenCalled();

    await userEvent.keyboard('{Escape}');
    await expect.poll(modalOpen).toBe(false);
    await expect.poll(() => closed.mock.calls.length).toBe(1);
    expect(closed).toHaveBeenCalledWith(
      expect.objectContaining({
        detail: { reason: 'escape', phase: 'completion', openingId: expect.any(Number) },
      }),
    );
  });

  it.each([true, false])(
    'S9 Escape in a host overlay respecting cancellation: %s',
    async (respectCancellation) => {
      const el = await mountSelect('value="es"');
      const overlay = document.createElement('div');
      overlay.popover = 'manual';
      const cancelled: boolean[] = [];
      overlay.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape') return;
        cancelled.push(event.defaultPrevented);
        if (!respectCancellation || !event.defaultPrevented) overlay.hidePopover();
      });
      overlay.append(el);
      main().append(overlay);
      overlay.showPopover();

      trigger(el).focus();
      await userEvent.keyboard('{ArrowDown}{ArrowDown}');
      const listbox = el.shadowRoot?.querySelector('[role="listbox"]');
      await expect.poll(() => listbox?.matches(':popover-open')).toBe(true);
      await userEvent.keyboard('{Escape}');
      expect(listbox?.matches(':popover-open')).toBe(false);
      expect(el.value).toBe('es');
      expect(cancelled).toEqual([true]);
      expect(overlay.matches(':popover-open')).toBe(respectCancellation);

      if (respectCancellation) {
        await userEvent.keyboard('{Escape}');
        expect(cancelled).toEqual([true, false]);
        expect(overlay.matches(':popover-open')).toBe(false);
      }
    },
  );

  // The active option is what assistive technology announces: it must never
  // point at an option that stopped being available while the list is open.
  it('S22 moves the highlight off an option that is disabled or removed while the list is open', async () => {
    const el = await mountSelect();
    const events: string[] = [];
    el.addEventListener('input', () => events.push('input'));
    el.addEventListener('change', () => events.push('change'));
    const activeText = (): string =>
      el.shadowRoot
        ?.getElementById(trigger(el).getAttribute('aria-activedescendant') ?? '')
        ?.textContent.trim() ?? '';

    trigger(el).focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(activeText).toBe('Spain');

    el.querySelector('ki-option[value="es"]')?.setAttribute('disabled', '');
    await expect.poll(activeText).toBe('France');

    el.querySelector('ki-option[value="fr"]')?.remove();
    await expect.poll(activeText).toBe('Portugal');

    expect(trigger(el).getAttribute('aria-expanded')).toBe('true');
    expect(el.value).toBe('');
    expect(events).toEqual([]);
  });

  it('S13 S24 submits selected values and omits unselected values', async () => {
    const selected = await mountForm('value="fr"');
    expect(new FormData(selected.form).get('country')).toBe('fr');

    const empty = await mountForm();
    expect(new FormData(empty.form).has('country')).toBe(false);
  });

  it('S24 does not auto-select an empty-value option when no default is declared', async () => {
    const { form, el } = await mountForm(
      '',
      `<ki-option value="">None</ki-option><ki-option value="fr">France</ki-option>`,
    );

    expect(el.value).toBe('');
    expect(valueText(el)).toBe('Choose a country');
    expect(new FormData(form).has('country')).toBe(false);
  });

  it('S16 a disabled required select is not reported invalid', async () => {
    const { el } = await mountForm('required disabled');

    expect(trigger(el).getAttribute('aria-invalid')).toBe('false');
    expect(el.matches(':state(user-invalid)')).toBe(false);
  });

  it('S6 keeps the keyboard focus halo with component effect shadows disabled (#349)', async () => {
    const el = await mountSelect();
    disableComponentEffectShadows(el);

    await userEvent.keyboard('{Tab}');

    const button = trigger(el);
    expect(button.matches(':focus-visible')).toBe(true);
    await expect
      .poll(() => getComputedStyle(button, '::before').boxShadow)
      .toMatch(/0px 0px 0px 3px/u);
  });

  it('S14 / 067 S4 keeps the themed invalid ring with component effect shadows disabled (#349)', async () => {
    const { form, el } = await mountForm('required');
    disableComponentEffectShadows(el);
    el.style.setProperty('--ki-focus-danger', '0 0 0 4px rgb(150 30 70 / 40%)');

    form.requestSubmit();

    const button = trigger(el);
    await expect.element(button).toHaveAttribute('aria-invalid', 'true');
    await expect
      .poll(() => getComputedStyle(button, '::before').boxShadow)
      .toBe(resolvedShadowToken(button, '--ki-focus-danger'));
  });

  it('S14 blocks required empty submission and clears invalid after commit', async () => {
    const { form, el } = await mountForm('required');
    let submitted = false;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submitted = true;
    });

    form.requestSubmit();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(submitted).toBe(false);
    expect(trigger(el).getAttribute('aria-invalid')).toBe('true');
    expect(el.matches(':invalid')).toBe(true);

    // The theme's danger ring composes over the trigger's rest elevation.
    // Poll while its box-shadow transition settles.
    const button = trigger(el);
    const dangerRing = resolvedShadowToken(button, '--ki-focus-danger');
    await expect.poll(() => getComputedStyle(button, '::before').boxShadow).toBe(dangerRing);
    expect(hasVisibleShadow(dangerRing)).toBe(true);

    trigger(el).click();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    rows(el)[1]?.click();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(trigger(el).getAttribute('aria-invalid')).toBe('false');

    const emptyOption = await mountForm(
      'required',
      `<ki-option value="">Choose</ki-option><ki-option value="fr">France</ki-option>`,
    );
    trigger(emptyOption.el).click();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    rows(emptyOption.el)[0]?.click();
    expect(emptyOption.el.matches(':invalid')).toBe(true);
  });

  it('S15 resets to the declared value silently', async () => {
    const { form, el } = await mountForm('value="fr"');
    const changes: Event[] = [];
    el.addEventListener('change', (event) => changes.push(event));

    trigger(el).click();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    rows(el)[2]?.click();
    expect(el.value).toBe('pt');

    form.reset();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(el.value).toBe('fr');
    expect(valueText(el)).toBe('France');
    expect(changes).toHaveLength(1);
  });

  it('S15 resetting a form after a blocked submission clears the invalid state', async () => {
    const { form, el } = await mountForm('required');
    form.addEventListener('submit', (event) => {
      event.preventDefault();
    });

    form.requestSubmit();
    await expect.element(trigger(el)).toHaveAttribute('aria-invalid', 'true');
    form.reset();

    await expect.element(trigger(el)).toHaveAttribute('aria-invalid', 'false');
    expect(el.value).toBe('');
  });

  it('S16 honors disabled fieldsets', async () => {
    const { form, el } = await mountForm('value="fr"');
    const fieldset = document.createElement('fieldset');
    fieldset.disabled = true;
    while (form.firstChild) {
      fieldset.append(form.firstChild);
    }
    form.append(fieldset);
    await new Promise((resolve) => requestAnimationFrame(resolve));

    trigger(el).click();
    expect(trigger(el).disabled).toBe(true);
    expect(trigger(el).getAttribute('aria-expanded')).toBe('false');
    expect(new FormData(form).has('country')).toBe(false);
  });

  it('S18 honors a forced dark scheme: the trigger and the open options panel repaint', async () => {
    const el = await mountSelect('value="fr"');
    trigger(el).click();
    await expect.element(trigger(el)).toHaveAttribute('aria-expanded', 'true');

    expect(await repaintedUnderForcedDark(el)).toEqual(
      expect.arrayContaining(['trigger', 'listbox', 'option']),
    );
  });

  it('S17 S19 rethemes with material3 and keeps RTL logical ordering', async () => {
    const el = await mountSelect();
    const baseBg = getComputedStyle(trigger(el)).backgroundColor;
    const style = document.createElement('style');
    style.textContent = material3Css;
    document.head.append(style);
    document.documentElement.setAttribute('data-ki-theme', 'material3');
    // Poll: background-color is motion-gated (120ms transition), so the first
    // frame after retheming may still be mid-transition.
    await expect.poll(() => getComputedStyle(trigger(el)).backgroundColor).not.toBe(baseBg);

    trigger(el).click();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(getComputedStyle(rowAt(el, 0)).backgroundColor).toBeTruthy();

    document.documentElement.setAttribute('dir', 'rtl');
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const valueBox = el.shadowRoot?.querySelector('[part="value"]')?.getBoundingClientRect();
    const indicatorBox = el.shadowRoot
      ?.querySelector('[part="indicator"]')
      ?.getBoundingClientRect();
    expect(valueBox && indicatorBox ? valueBox.left > indicatorBox.left : false).toBe(true);
  });

  it('S17 paints the dropdown trigger geometry, typography, and flat surface', async () => {
    const el = await mountSelect();
    const triggerEl = trigger(el);
    const cs = getComputedStyle(triggerEl);

    // Input_cell: min-height 40px border-box, padding-inline 10px (Space/lg),
    // radius 10px (Radius/component/radius_md), 1px hairline border.
    expect(triggerEl.getBoundingClientRect().height).toBe(40);
    expect(cs.paddingInlineStart).toBe('10px');
    expect(cs.paddingInlineEnd).toBe('10px');
    expect(cs.borderTopLeftRadius).toBe('10px');
    expect(cs.borderBlockStartWidth).toBe('1px');

    // Value text UI/Body 1/medium: 13px / 24px / weight 600.
    expect(cs.fontSize).toBe('13px');
    expect(cs.fontWeight).toBe('600');
    expect(cs.lineHeight).toBe('24px');

    expect(cs.backgroundColor).toBe('rgb(255, 255, 255)');
    expect(hasVisibleShadow(cs.boxShadow)).toBe(false);

    // Input_label row: UI/Para/medium 13/20/600 with 2px (Space/xxs) inset.
    const label = el.shadowRoot?.querySelector('[part="label"]');
    expect(label).toBeInstanceOf(HTMLElement);
    const labelCs = label ? getComputedStyle(label) : null;
    expect(labelCs?.paddingInlineStart).toBe('2px');
    expect(labelCs?.fontSize).toBe('13px');
    expect(labelCs?.fontWeight).toBe('600');
    expect(labelCs?.lineHeight).toBe('20px');
  });

  it('S17 draws the indicator as an 18px slot with an inset hairline chevron that flips open', async () => {
    const el = await mountSelect();
    const indicator = el.shadowRoot?.querySelector('[part="indicator"]');
    expect(indicator).toBeInstanceOf(HTMLElement);
    if (!indicator) {
      throw new Error('missing indicator');
    }

    // 18x18 icon slot; the glyph is an 8px (Space/md) border-box square whose
    // trailing hairlines rotate into a ~11x6px chevron (box no longer paints).
    const box = indicator.getBoundingClientRect();
    expect(box.width).toBe(18);
    expect(box.height).toBe(18);
    const glyph = getComputedStyle(indicator, '::before');
    expect(glyph.borderBottomWidth).toBe('1px');
    expect(glyph.borderRightWidth).toBe('1px');
    // 8px BORDER-BOX square carrying the trailing hairlines. Chromium
    // resolves the `width` property to its used value, which under
    // `box-sizing: border-box` describes the border box (8px), not the 7px
    // content box the first draft of this assertion predicted.
    expect(glyph.boxSizing).toBe('border-box');
    expect(glyph.width).toBe('8px');
    expect(glyph.transform).not.toBe('none');

    // Open state rotates the chevron half a turn (transform-only motion).
    const restTransform = glyph.transform;
    trigger(el).click();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await expect
      .poll(() => getComputedStyle(indicator, '::before').transform)
      .not.toBe(restTransform);
  });

  it('S17 S3 opens a Dropmenu panel with the expected fill, row geometry and elevation', async () => {
    const el = await mountSelect();
    trigger(el).click();
    await new Promise((resolve) => requestAnimationFrame(resolve));

    // Dropmenu panel (12127:30113): radius 16px (Radius/big-component/xs),
    // Body padding 8px (Space/md) and Elevation/e3.
    const listbox = el.shadowRoot?.querySelector('[part="listbox"]');
    expect(listbox).toBeInstanceOf(HTMLElement);
    const listboxCs = listbox ? getComputedStyle(listbox) : null;
    expect(listboxCs?.borderTopLeftRadius).toBe('16px');
    expect(listboxCs?.paddingBlockStart).toBe('8px');
    expect(listboxCs?.paddingInlineStart).toBe('8px');
    expect(listboxCs?.backdropFilter).toBe('none');
    expect(listboxCs?.backgroundImage).toBe('none');
    expect(listboxCs?.boxShadow).not.toBe('none');

    // Menu rows: height 36px (Space/11xl), radius 12px, padding-inline 8px,
    // label UI/Para/medium 13/20/600.
    const row = rowAt(el, 0);
    const rowCs = getComputedStyle(row);
    expect(rowCs.minHeight).toBe('36px');
    expect(rowCs.borderTopLeftRadius).toBe('12px');
    expect(rowCs.paddingInlineStart).toBe('8px');
    expect(rowCs.fontSize).toBe('13px');
    expect(rowCs.fontWeight).toBe('600');
    expect(rowCs.lineHeight).toBe('20px');

    // Pointer-open highlights the first enabled row: the hover_overlay_inverse
    // wash rides Elevation/e1. Poll: box-shadow is motion-gated (120ms).
    expect(row.getAttribute('data-highlighted')).toBe('true');
    await expect.poll(() => getComputedStyle(rowAt(el, 0)).boxShadow).not.toBe('none');
  });

  it('S17 hovers with a hover_overlay_inverse wash over the same rest fill', async () => {
    const el = await mountSelect();
    const restBg = getComputedStyle(trigger(el)).backgroundColor;

    await userEvent.hover(trigger(el));

    // Figma hover: SAME fill + hover_overlay_inverse gradient (Black/3 light);
    // the fill must NOT step to another surface.
    await expect
      .poll(() => getComputedStyle(trigger(el)).backgroundImage)
      .toContain('linear-gradient');
    expect(getComputedStyle(trigger(el)).backgroundColor).toBe(restBg);
  });
});

// The label is a sibling of the trigger, so it cannot inherit the trigger's
// state: the select sets the label ink per state (the trigger ink matrix,
// research D8 of 005: rest, hover, focus, disabled), and while the select is
// disabled the help line dims with the label (spec 042 D9). Each expected ink
// is read from the token it resolves to, so the assertions hold in any theme.
describe('ki-select label ink follows the state of the select', () => {
  const HELP = 'Where we send the parcel';

  /** The colour `token` resolves to on this page. */
  function tokenInk(token: string): string {
    const probe = document.createElement('span');
    probe.style.color = `var(${token})`;
    main().append(probe);
    const ink = getComputedStyle(probe).color;
    probe.remove();
    return ink;
  }

  function partInk(host: HTMLElement, part: string): string {
    const element = host.shadowRoot?.querySelector(`[part="${part}"]`);
    if (!element) {
      throw new Error(`missing ${part} part`);
    }
    return getComputedStyle(element).color;
  }

  /** Rests the pointer on the button after the select, off every part of it. */
  async function pointerAway(): Promise<void> {
    const after = main().querySelector('#after');
    if (!after) {
      throw new Error('missing the button after the select');
    }
    await userEvent.hover(after);
  }

  it('S3 a disabled select dims its label and help line to the disabled ink the other fields use', async () => {
    const el = await mountSelect(`disabled help-text="${HELP}"`);
    const input = document.createElement('ki-input');
    input.setAttribute('label', 'Email');
    input.setAttribute('disabled', '');
    main().append(input);
    await customElements.whenDefined('ki-input');
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await pointerAway();
    const disabledInk = tokenInk('--ki-select-disabled-label-fg');
    expect(disabledInk).not.toBe(tokenInk('--ki-select-rest-label-fg'));

    expect(partInk(el, 'label')).toBe(disabledInk);
    expect(partInk(el, 'help')).toBe(disabledInk);
    expect(partInk(el, 'label')).toBe(partInk(input, 'label'));
  });

  it('S16 a disabled fieldset dims the label and help line, and enabling it restores them', async () => {
    const { form, el } = await mountForm(`help-text="${HELP}"`);
    await pointerAway();
    const restLabel = partInk(el, 'label');
    const restHelp = partInk(el, 'help');
    expect(restLabel).toBe(tokenInk('--ki-select-rest-label-fg'));
    const fieldset = document.createElement('fieldset');
    fieldset.disabled = true;
    while (form.firstChild) {
      fieldset.append(form.firstChild);
    }
    form.append(fieldset);
    const disabledInk = tokenInk('--ki-select-disabled-label-fg');
    expect(disabledInk).not.toBe(restLabel);
    expect(disabledInk).not.toBe(restHelp);

    await expect.poll(() => partInk(el, 'label')).toBe(disabledInk);
    expect(partInk(el, 'help')).toBe(disabledInk);

    fieldset.disabled = false;

    await expect.poll(() => partInk(el, 'label')).toBe(restLabel);
    expect(partInk(el, 'help')).toBe(restHelp);
  });

  it('S17 hovering the trigger gives the label its hover ink, and a disabled select keeps its disabled ink', async () => {
    const el = await mountSelect();
    await pointerAway();
    const restInk = tokenInk('--ki-select-rest-label-fg');
    const hoverInk = tokenInk('--ki-select-hover-label-fg');
    expect(hoverInk).not.toBe(restInk);
    expect(partInk(el, 'label')).toBe(restInk);

    await userEvent.hover(trigger(el));

    await expect.poll(() => partInk(el, 'label')).toBe(hoverInk);
    el.disabled = true;
    await expect.poll(() => partInk(el, 'label')).toBe(tokenInk('--ki-select-disabled-label-fg'));
    await pointerAway();
  });

  it('S6 reaching the trigger with the keyboard gives the label its focus ink until focus moves on', async () => {
    const el = await mountSelect();
    await pointerAway();
    const restInk = tokenInk('--ki-select-rest-label-fg');
    const focusInk = tokenInk('--ki-select-focus-label-fg');
    expect(focusInk).not.toBe(restInk);
    expect(partInk(el, 'label')).toBe(restInk);

    await userEvent.tab();

    expect(trigger(el).matches(':focus-visible')).toBe(true);
    await expect.poll(() => partInk(el, 'label')).toBe(focusInk);
    await userEvent.tab();
    expect(document.activeElement?.id).toBe('after');
    await expect.poll(() => partInk(el, 'label')).toBe(restInk);
  });
});

// APG select-only combobox: printable characters move the active option to
// the next one that starts with what was typed. Characters typed in quick
// succession build one string; a pause starts a new one.
describe('ki-select typeahead', () => {
  const countries = `
    <ki-option value="es">Spain</ki-option>
    <ki-option value="fr">France</ki-option>
    <ki-option value="pt">Portugal</ki-option>
    <ki-option value="pl">Poland</ki-option>
  `;

  function activeOption(el: KiSelectElement): string {
    const id = trigger(el).getAttribute('aria-activedescendant') ?? '';
    return el.shadowRoot?.getElementById(id)?.textContent ?? '';
  }

  /** Open from the keyboard with no selection: "Spain" is the active option. */
  async function openCountries(): Promise<KiSelectElement> {
    const el = await mountSelect('', countries);
    trigger(el).focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(() => activeOption(el)).toBe('Spain');
    return el;
  }

  it('S27 typing a character on the closed select opens it on the matching option', async () => {
    const el = await mountSelect('', countries);
    trigger(el).focus();

    await userEvent.keyboard('f');

    await expect.element(trigger(el)).toHaveAttribute('aria-expanded', 'true');
    await expect.poll(() => activeOption(el)).toBe('France');
    // Typing moves the active option; it never commits.
    expect(el.value).toBe('');
  });

  it('S27 typing a character moves the active option of the open select', async () => {
    const el = await openCountries();

    await userEvent.keyboard('f');

    await expect.poll(() => activeOption(el)).toBe('France');
    expect(el.value).toBe('');
  });

  it('S27 characters typed in quick succession match as one string', async () => {
    const el = await openCountries();

    await userEvent.keyboard('pol');

    await expect.poll(() => activeOption(el)).toBe('Poland');
  });

  it('S27 repeating a character walks the options that start with it', async () => {
    const el = await openCountries();

    await userEvent.keyboard('p');
    await expect.poll(() => activeOption(el)).toBe('Portugal');
    await userEvent.keyboard('p');
    await expect.poll(() => activeOption(el)).toBe('Poland');
    await userEvent.keyboard('p');
    await expect.poll(() => activeOption(el)).toBe('Portugal');
  });

  it('S27 a pause starts a new string instead of extending the previous one', async () => {
    await browserCommands.installClock();
    try {
      const el = await openCountries();
      await browserCommands.pauseClock();

      await userEvent.keyboard('p');
      // Under the paused clock Stencil renders only once a frame elapses.
      await browserCommands.fastForwardClock(20);
      expect(activeOption(el)).toBe('Portugal');

      // Typed straight after "p", the "f" would read "pf" and match nothing.
      await browserCommands.fastForwardClock(600);
      await userEvent.keyboard('f');
      await browserCommands.fastForwardClock(20);

      expect(activeOption(el)).toBe('France');
    } finally {
      await browserCommands.resumeClock();
    }
  });

  it('S27 a string no option starts with leaves the active option where it was', async () => {
    const el = await openCountries();

    await userEvent.keyboard('pf');

    await expect.poll(() => activeOption(el)).toBe('Portugal');
  });

  it('S27 S22 typeahead skips a disabled option', async () => {
    const el = await mountSelect(
      '',
      `<ki-option value="es">Spain</ki-option><ki-option value="pt" disabled>Portugal</ki-option><ki-option value="pl">Poland</ki-option>`,
    );
    trigger(el).focus();

    await userEvent.keyboard('p');

    await expect.poll(() => activeOption(el)).toBe('Poland');
  });

  it('S27 the matching option is brought into view in a list longer than the panel', async () => {
    const letters = [
      'Alpha',
      'Beta',
      'Gamma',
      'Delta',
      'Epsilon',
      'Zeta',
      'Eta',
      'Theta',
      'Iota',
      'Kappa',
      'Lambda',
      'Mu',
    ];
    const el = await mountSelect(
      '',
      letters.map((letter) => `<ki-option>${letter}</ki-option>`).join(''),
    );
    trigger(el).focus();

    await userEvent.keyboard('k');

    await expect.poll(() => activeOption(el)).toBe('Kappa');
    const listbox = el.shadowRoot?.querySelector('[part="listbox"]');
    if (!listbox) {
      throw new Error('missing listbox');
    }
    // Both boxes are read together on every attempt: the panel is still
    // easing in when the highlight lands, so a box read once goes stale.
    await expect
      .poll(() => {
        const panel = listbox.getBoundingClientRect();
        const row = rowAt(el, 9).getBoundingClientRect();
        return row.top >= panel.top && row.bottom <= panel.bottom;
      })
      .toBe(true);
  });
});

// WCAG 2.4.7 / 1.4.11 / 1.4.1: whoever moves through the list with the arrow
// keys must be able to see where they are, and the committed choice must not
// rest on a tint alone. Measured on the rendered result, in every theme and
// scheme the tokens ship, against the panel the rows actually sit on.
describe('ki-select active and selected options can be told apart', () => {
  const contexts = [
    { theme: 'onmars', scheme: 'light' },
    { theme: 'onmars', scheme: 'dark' },
    { theme: 'material3', scheme: 'light' },
    { theme: 'material3', scheme: 'dark' },
  ] as const;

  type Rgba = [red: number, green: number, blue: number, alpha: number];

  function parseColor(color: string): Rgba {
    // A colour computed from color-mix(), such as a translucent ramp variant
    // (spec 001 S15), serializes as color(srgb …) with channels from 0 to 1.
    const srgb = /color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)/u.exec(color);
    if (srgb !== null) {
      return [
        Number(srgb[1]) * 255,
        Number(srgb[2]) * 255,
        Number(srgb[3]) * 255,
        srgb[4] === undefined ? 1 : Number(srgb[4]),
      ];
    }
    const channels =
      /rgba?\(([^)]+)\)/
        .exec(color)?.[1]
        ?.split(/[\s,/]+/)
        .map(Number) ?? [];
    const [red, green, blue, alpha = 1] = channels;
    if (red === undefined || green === undefined || blue === undefined) {
      throw new Error(`Unparseable color: ${color}`);
    }
    return [red, green, blue, alpha];
  }

  function over([red, green, blue, alpha]: Rgba, [backRed, backGreen, backBlue]: Rgba): Rgba {
    const mix = (front: number, back: number): number => front * alpha + back * (1 - alpha);
    return [mix(red, backRed), mix(green, backGreen), mix(blue, backBlue), 1];
  }

  /** WCAG relative luminance. */
  function luminance([red, green, blue]: Rgba): number {
    const channel = (value: number): number => {
      const normalized = value / 255;
      return normalized <= 0.040_45 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue);
  }

  function contrast(first: Rgba, second: Rgba): number {
    const lighter = Math.max(luminance(first), luminance(second));
    const darker = Math.min(luminance(first), luminance(second));
    return (lighter + 0.05) / (darker + 0.05);
  }

  /** The panel as painted: its (possibly translucent) fill over the page. */
  function panel(el: KiSelectElement): Rgba {
    const listbox = el.shadowRoot?.querySelector('[part="listbox"]');
    if (!listbox) {
      throw new Error('missing listbox');
    }
    return over(
      parseColor(getComputedStyle(listbox).backgroundColor),
      parseColor(getComputedStyle(document.body).backgroundColor),
    );
  }

  /** France is selected; the keyboard has moved the active option to Portugal. */
  async function openWithPortugalActive(
    theme: (typeof contexts)[number]['theme'],
    scheme: (typeof contexts)[number]['scheme'],
  ): Promise<KiSelectElement> {
    const el = await mountSelect('value="fr"');
    const page = document.createElement('style');
    // The page contract (@kimen/tokens/css/base): the page sits on surface s0.
    page.textContent = `${material3Css} body { background-color: var(--ki-surface-s0); }`;
    document.body.append(page);
    document.documentElement.setAttribute('data-ki-theme', theme);
    document.documentElement.setAttribute('data-ki-color-scheme', scheme);

    trigger(el).focus();
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(trigger(el)).toHaveAttribute('aria-activedescendant', rowAt(el, 2).id);
    return el;
  }

  it.each(contexts)(
    'S7 the keyboard-active option shows an indicator at 3:1 or more against the panel ($theme $scheme)',
    async ({ theme, scheme }) => {
      const el = await openWithPortugalActive(theme, scheme);
      const current = rowAt(el, 2);
      expect(current.getAttribute('data-highlighted')).toBe('true');
      const active = getComputedStyle(current);

      expect(active.outlineStyle).toBe('solid');
      expect(Number.parseFloat(active.outlineWidth)).toBeGreaterThanOrEqual(2);
      expect(contrast(parseColor(active.outlineColor), panel(el))).toBeGreaterThanOrEqual(3);
      // The indicator says where the keyboard is: no other row carries it.
      expect(getComputedStyle(rowAt(el, 0)).outlineStyle).toBe('none');
      expect(getComputedStyle(rowAt(el, 1)).outlineStyle).toBe('none');
    },
  );

  it.each(contexts)(
    'S12 the selected option carries a mark that does not rely on colour ($theme $scheme)',
    async ({ theme, scheme }) => {
      const el = await openWithPortugalActive(theme, scheme);
      const mark = getComputedStyle(rowAt(el, 1), '::after');

      // A drawn glyph in the label ink, not text and not a tint.
      expect(mark.content).toBe('""');
      expect(Number.parseFloat(mark.inlineSize)).toBeGreaterThan(0);
      expect(Number.parseFloat(mark.blockSize)).toBeGreaterThan(0);
      expect(Number.parseFloat(mark.borderBlockEndWidth)).toBeGreaterThan(0);
      expect(mark.borderBlockEndColor).toBe(getComputedStyle(rowAt(el, 1)).color);
      expect(contrast(parseColor(mark.borderBlockEndColor), panel(el))).toBeGreaterThanOrEqual(3);
      // Unselected rows, the active one included, carry no mark.
      expect(getComputedStyle(rowAt(el, 0), '::after').content).toBe('none');
      expect(getComputedStyle(rowAt(el, 2), '::after').content).toBe('none');
    },
  );
});

describe('ki-select boolean attributes', () => {
  async function frames(count = 2): Promise<void> {
    for (let index = 0; index < count; index += 1) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
  }

  it('S28 disabled="false" and required="false" leave the select operable and optional', async () => {
    const { form, el } = await mountForm('disabled="false" required="false"');
    expect(trigger(el).disabled).toBe(false);
    expect(trigger(el).getAttribute('aria-required')).toBeNull();
    expect(form.checkValidity()).toBe(true);

    trigger(el).click();
    await frames();
    expect(trigger(el).getAttribute('aria-expanded')).toBe('true');
  });

  it('S28 disabled="false" keeps an option selectable in markup and after the first render', async () => {
    const el = await mountSelect(
      '',
      `<ki-option value="es">Spain</ki-option><ki-option value="fr" disabled="false">France</ki-option><ki-option value="pt" disabled>Portugal</ki-option>`,
    );
    trigger(el).click();
    await frames();
    rowAt(el, 1).click();
    await frames();
    expect(el.value).toBe('fr');

    el.querySelector('[value="pt"]')?.setAttribute('disabled', 'false');
    trigger(el).click();
    await frames();
    rowAt(el, 2).click();
    await frames();
    expect(el.value).toBe('pt');
  });

  it('S14 clearing the required property lifts the requirement from the form', async () => {
    const { form, el } = await mountForm('required');
    expect(form.checkValidity()).toBe(false);

    el.required = false;
    await frames();

    expect(form.checkValidity()).toBe(true);
    expect(el.matches(':invalid')).toBe(false);
    expect(trigger(el).hasAttribute('aria-required')).toBe(false);
  });
});

it('S29 changing the select hover token repaints the hovered trigger alone', async () => {
  const el = await mountSelect();
  const control = trigger(el);
  try {
    await browserCommands.emulateReducedMotion('reduce');
    el.style.setProperty('--ki-select-hover-bg', 'rgb(210, 235, 250)');
    expect(getComputedStyle(control).backgroundColor).not.toBe('rgb(210, 235, 250)');
    await userEvent.hover(control);
    await expect.poll(() => getComputedStyle(control).backgroundColor).toBe('rgb(210, 235, 250)');
  } finally {
    await browserCommands.emulateReducedMotion(null);
    cleanup();
  }
});

it.each([
  ['no-preference', 'matrix(0.98, 0, 0, 0.98, 0, 0)'],
  ['reduce', 'none'],
] as const)('uses the prescribed trigger press transform with %s motion', async (motion, paint) => {
  const control = trigger(await mountSelect());
  try {
    await browserCommands.emulateReducedMotion(motion);
    await browserCommands.setMousePressed('ki-select [part="trigger"]');
    await expect.poll(() => getComputedStyle(control).transform).toBe(paint);
  } finally {
    await browserCommands.setMousePressed(null);
    await browserCommands.emulateReducedMotion(null);
    cleanup();
  }
});

it('gives a held Space key the same select press feedback and clears it on release', async () => {
  const control = trigger(await mountSelect());
  const transform = () => getComputedStyle(control).transform;
  try {
    await browserCommands.emulateReducedMotion('no-preference');
    control.focus();
    await userEvent.keyboard('{ >}');
    await expect.poll(transform).toBe('matrix(0.98, 0, 0, 0.98, 0, 0)');
  } finally {
    await userEvent.keyboard('{/ }');
    await browserCommands.emulateReducedMotion(null);
  }
  await expect.poll(transform).toBe('none');
  cleanup();
});
