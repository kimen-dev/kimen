// @spec:012-ki-dialog
import baseCss from '@kimen/tokens/css/base?raw';
import coreCss from '@kimen/tokens/css/core?raw';
import dialogCss from '@kimen/tokens/css/ki-dialog?raw';
import inputCss from '@kimen/tokens/css/ki-input?raw';
import { afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { defineCustomElement as defineKiDialog } from '../dist/components/ki-dialog.js';
import { defineCustomElement as defineKiInput } from '../dist/components/ki-input.js';
import { settleEntryMotion } from './axe';

beforeAll(() => {
  defineKiDialog();
  defineKiInput();
});

afterEach(() => {
  document.body.replaceChildren();
});

it.each(['wrapped', 'unowned', 'associated'] as const)(
  'S1 S2 probes footer submission with and without the dialog sheet (%s)',
  async (placement) => {
    const sharedStyles = document.createElement('style');
    sharedStyles.textContent = `${baseCss}\n${coreCss}\n${inputCss}`;
    const dialogSheet = document.createElement('style');
    dialogSheet.textContent = dialogCss;
    const field = '<ki-input label="Title" name="title" value="Design review"></ki-input>';
    const action = `<button slot="footer" id="save" type="submit" ${placement === 'associated' ? 'form="edit"' : ''}>Save</button>`;
    const fixture = document.createElement('main');
    const content = placement === 'wrapped' ? field : `<form id="edit">${field}</form>`;
    const markup = `<ki-dialog open heading="Edit">${content}${action}</ki-dialog>`;
    fixture.innerHTML = placement === 'wrapped' ? `<form id="edit">${markup}</form>` : markup;
    document.body.append(sharedStyles, dialogSheet, fixture);

    const form = fixture.querySelector('form');
    const dialog = fixture.querySelector('ki-dialog');
    const button = fixture.querySelector('button');
    const inputHost = fixture.querySelector('ki-input');
    if (!form || !dialog || !button || !inputHost) throw new Error('Missing footer submit fixture');
    await expect.element(page.getByRole('dialog', { name: 'Edit' })).toBeVisible();
    await settleEntryMotion();
    const footer = dialog.shadowRoot?.querySelector<HTMLElement>('[part="footer"]');
    const input = inputHost.shadowRoot?.querySelector('input');
    if (!footer || !input) throw new Error('Missing footer or input');

    const submits: (string | null)[] = [];
    let clicks = 0;
    button.addEventListener('click', () => {
      clicks += 1;
    });
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submits.push(event.submitter?.id ?? null);
    });

    for (const withSheet of [true, false]) {
      dialogSheet.media = withSheet ? 'all' : 'not all';
      const owner = button.form?.id ?? null;
      const slot = button.assignedSlot?.name ?? null;
      const display = getComputedStyle(footer).display;
      const buttonDisplay = getComputedStyle(button).display;
      const hidden = footer.hidden;
      let pointerError: string | null = null;
      try {
        // Force bypasses the locator's hit-test check, but sends a real
        // pointer click. The listener tells us whether the button received it.
        await page.elementLocator(button).click({ force: true, timeout: 1000 });
      } catch (error) {
        pointerError = String(error);
      }
      const pointer = submits.splice(0);
      const pointerHits = clicks;
      button.click();
      const programmatic = submits.splice(0);
      input.focus();
      await userEvent.keyboard('{Enter}');
      const enter = submits.splice(0);
      const observed = {
        withSheet,
        owner,
        slot,
        display,
        buttonDisplay,
        hidden,
        pointerError,
        pointerHits,
        pointer,
        programmatic,
        enter,
      };
      const evidence = JSON.stringify(observed);
      console.info('Dialog footer submit probe', evidence);
      const owned = placement !== 'unowned';
      expect.soft(owner, evidence).toBe(owned ? 'edit' : null);
      expect.soft(slot, evidence).toBe('footer');
      expect.soft(display, evidence).toBe('block');
      expect.soft(buttonDisplay, evidence).not.toBe('none');
      expect.soft(hidden, evidence).toBe(false);
      expect.soft(pointerError, evidence).toBeNull();
      expect.soft(pointerHits, evidence).toBe(1);
      expect.soft(pointer, evidence).toEqual(owned ? ['save'] : []);
      expect.soft(programmatic, evidence).toEqual(owned ? ['save'] : []);
      expect.soft(enter, evidence).toEqual(owned ? ['save'] : [null]);
      clicks = 0;
    }
  },
);
