// @spec:002-ki-button
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { defineAllComponents } from './all-components';

const browserCommands = commands as unknown as {
  ariaSnapshotByRole: (role: 'button', name: string) => Promise<string>;
};

const style = document.createElement('style');
style.textContent = tokensCss;

beforeAll(() => {
  defineAllComponents();
  document.head.append(style);
});

afterEach(() => {
  document.body.replaceChildren();
});

afterAll(() => {
  style.remove();
});

function mount(markup: string): HTMLElement {
  const fixture = document.createElement('main');
  fixture.innerHTML = markup;
  document.body.append(fixture);
  return fixture;
}

async function controlOf(host: Element | null): Promise<HTMLButtonElement> {
  const control = () => host?.shadowRoot?.querySelector('button');
  await expect.poll(control).toBeInstanceOf(HTMLButtonElement);
  const target = control();
  if (!target) throw new Error('Expected the inner button');
  return target;
}

it('S40 follows application disclosure state on Enter and Space, including removal', async () => {
  const fixture = mount(`
    <ki-button type="button" aria-expanded="false" aria-controls="details">Details</ki-button>
    <section id="details" aria-label="Order details" hidden>Ships tomorrow</section>
  `);
  const host = fixture.querySelector('ki-button');
  const panel = fixture.querySelector<HTMLElement>('#details');
  const control = await controlOf(host);
  if (!host || !panel) throw new Error('Expected a disclosure trigger and panel');

  host.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    host.setAttribute('aria-expanded', String(!panel.hidden));
  });

  const button = page.getByRole('button', { name: 'Details' });
  const region = page.getByRole('region', { name: 'Order details' });
  await expect.element(button).toHaveAttribute('aria-expanded', 'false');
  await expect.element(region).not.toBeInTheDocument();
  control.focus();
  await userEvent.keyboard('{Enter}');
  await expect.element(page.getByRole('button', { name: 'Details', expanded: true })).toBeVisible();
  expect(await browserCommands.ariaSnapshotByRole('button', 'Details')).toContain('[expanded]');
  await expect.element(region).toBeVisible();
  expect(region.element()).toBe(panel);
  if ('ariaControlsElements' in control) expect(control.ariaControlsElements).toEqual([panel]);
  await userEvent.keyboard('[Space]');
  await expect.element(button).toHaveAttribute('aria-expanded', 'false');
  expect(panel.hidden).toBe(true);
  await expect.element(region).not.toBeInTheDocument();
  // Focus stays on the inner button: the document reports the host and the
  // shadow root reports the button (HTML focus rules for shadow trees).
  expect(document.activeElement).toBe(host);
  expect(host.shadowRoot?.activeElement).toBe(button.element());

  host.removeAttribute('aria-expanded');
  await expect.element(button).not.toHaveAttribute('aria-expanded');
});

it('S40 resolves ID references in the host tree after replacement, ID changes and removal', async () => {
  const fixture = mount('<div id="panel"></div>');
  const tree = fixture.attachShadow({ mode: 'open' });
  tree.innerHTML = `
    <ki-button type="button" aria-controls="panel absent note">Details</ki-button>
    <section id="panel">Original panel</section><p id="note">Note</p>
  `;
  const host = tree.querySelector('ki-button');
  const original = tree.getElementById('panel');
  const note = tree.getElementById('note');
  const control = await controlOf(host);
  if (!host || !original || !note) throw new Error('Expected shadow-tree disclosure targets');
  if (!Reflect.has(control, 'ariaControlsElements')) {
    expect(control.getAttribute('aria-controls')).toBeNull();
    return;
  }
  await expect.poll(() => control.ariaControlsElements).toEqual([original, note]);

  const replacement = original.cloneNode(true) as HTMLElement;
  original.replaceWith(replacement);
  await expect.poll(() => control.ariaControlsElements?.[0]).toBe(replacement);

  replacement.id = 'renamed';
  await expect.poll(() => control.ariaControlsElements).toEqual([note]);
  replacement.id = 'absent';
  await expect.poll(() => control.ariaControlsElements?.[0]).toBe(replacement);
  replacement.remove();
  await expect.poll(() => control.ariaControlsElements).toEqual([note]);

  host.removeAttribute('aria-controls');
  await expect.poll(() => control.ariaControlsElements).toBeNull();
});

it('S40 gives the dialog and menu ownership of their expanded state', async () => {
  const fixture = mount(`
    <ki-button id="dialog-trigger" commandfor="draft" command="show-modal">Draft</ki-button>
    <ki-dialog id="draft" heading="Draft">Preview</ki-dialog>
    <ki-button id="menu-trigger" type="button">Actions</ki-button>
    <ki-menu id="actions" anchor="menu-trigger"><ki-menu-item value="rename">Rename</ki-menu-item></ki-menu>
  `);
  for (const [triggerId, popup, name] of [
    ['dialog-trigger', 'dialog', 'Draft'],
    ['menu-trigger', 'menu', 'Actions'],
  ] as const) {
    const host = fixture.querySelector(`#${triggerId}`);
    const control = await controlOf(host);
    if (!host) throw new Error('Expected a popup trigger');
    await expect.poll(() => control.ariaHasPopup).toBe(popup);
    host.setAttribute('aria-expanded', 'true');
    await expect.poll(() => control.ariaExpanded).toBe('false');
    await page.getByRole('button', { name }).click();
    await expect.poll(() => control.ariaExpanded).toBe('true');
    host.removeAttribute('aria-expanded');
    await expect.poll(() => control.ariaExpanded).toBe('true');
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => control.ariaExpanded).toBe('false');
  }
});

it.each([true, false])(
  'S40 restores the latest app-owned disclosure after a menu is removed (authored initially: %s)',
  async (authoredInitially) => {
    const disclosure = authoredInitially ? 'aria-expanded="false" aria-controls="before"' : '';
    const fixture = mount(`
      <ki-button id="details" type="button" ${disclosure}>Details</ki-button>
      <section id="before">Old panel</section><section id="after">New panel</section>
      <ki-menu id="attached-menu" anchor="details"><ki-menu-item value="edit">Edit</ki-menu-item></ki-menu>
    `);
    const host = fixture.querySelector('ki-button');
    const menu = fixture.querySelector('ki-menu');
    const next = fixture.querySelector('#after');
    if (!host || !menu || !next)
      throw new Error('Expected the trigger, menu and replacement panel');
    const control = await controlOf(host);
    control.focus();
    await expect.poll(() => control.ariaHasPopup).toBe('menu');

    host.expanded = 'true';
    host.controls = 'after';
    expect(control.ariaExpanded).toBe('false');
    if (Reflect.has(control, 'ariaControlsElements')) {
      expect(control.ariaControlsElements).toEqual([menu]);
    }
    menu.remove();

    await expect.poll(() => control.ariaHasPopup).toBeNull();
    expect(host.expanded).toBe('true');
    expect(host.controls).toBe('after');
    expect(control.ariaExpanded).toBe('true');
    if (Reflect.has(control, 'ariaControlsElements')) {
      expect(control.ariaControlsElements).toEqual([next]);
    }
  },
);

it('S40 retains the app’s latest controls when a panel reuses the menu ID', async () => {
  const fixture = mount(`
    <ki-button id="details" type="button">Details</ki-button>
    <section id="other">Other panel</section>
    <ki-menu id="related" anchor="details"><ki-menu-item value="edit">Edit</ki-menu-item></ki-menu>
  `);
  const host = fixture.querySelector('ki-button');
  const menu = fixture.querySelector('ki-menu');
  if (!host || !menu) throw new Error('Expected the trigger and menu');
  const control = await controlOf(host);
  control.focus();
  await expect.poll(() => control.ariaHasPopup).toBe('menu');

  host.expanded = 'true';
  host.controls = 'other';
  await expect.poll(() => host.getAttribute('aria-controls')).toBe('other');
  host.controls = 'related';
  await expect.poll(() => host.getAttribute('aria-controls')).toBe('related');
  if (Reflect.has(control, 'ariaControlsElements')) {
    expect(control.ariaControlsElements).toEqual([menu]);
  }
  const panel = document.createElement('section');
  panel.id = 'related';
  panel.setAttribute('aria-label', 'Order details');
  panel.textContent = 'Ships tomorrow';
  menu.replaceWith(panel);

  await expect.poll(() => control.ariaHasPopup).toBeNull();
  expect(host.controls).toBe('related');
  expect(host.getAttribute('aria-controls')).toBe('related');
  expect(control.ariaExpanded).toBe('true');
  await expect.element(page.getByRole('region', { name: 'Order details' })).toBeVisible();
  if (Reflect.has(control, 'ariaControlsElements')) {
    await expect.poll(() => control.ariaControlsElements).toEqual([panel]);
  }
});
