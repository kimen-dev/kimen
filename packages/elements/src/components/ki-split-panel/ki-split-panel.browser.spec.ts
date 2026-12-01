// @spec:193-ki-split-panel
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { required } from '../../../browser-tests/display-structure';
import { defineCustomElement } from '../../../dist/components/ki-split-panel.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineCustomElement();
  styles.textContent = tokensCss;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(() => {
  fixture.replaceChildren();
});
afterAll(() => {
  fixture.remove();
  styles.remove();
});

function mount(markup: string): HTMLElement {
  fixture.innerHTML = markup;
  return required(fixture.querySelector('ki-split-panel'));
}

const split =
  '<ki-split-panel min="30" max="70" position="40" handle-label="Resize ticket list" style="inline-size:20rem;block-size:10rem"><section>Tickets</section><section>Details</section></ki-split-panel>';
const handle = () => page.getByRole('separator', { name: 'Resize ticket list' });

it('S1: clamps a captured drag and reports the committed ratio', async () => {
  const host = mount(split);
  const detail = vi.fn();
  host.addEventListener('ki-resize', (event) => {
    detail((event as CustomEvent<unknown>).detail);
  });
  await expect.element(handle()).toBeVisible();
  const rect = host.getBoundingClientRect();
  await userEvent.dragAndDrop(handle(), host, {
    targetPosition: { x: rect.width - 4, y: rect.height - 4 },
  });
  await expect.element(handle()).toHaveAttribute('aria-valuenow', '70');
  expect(detail).toHaveBeenCalledExactlyOnceWith({ position: 70, collapsed: false });
  const primary = required(host.shadowRoot?.querySelector('[part="start"]'));
  const available = rect.width - handle().element().getBoundingClientRect().width;
  expect(primary.getBoundingClientRect().width / available).toBeCloseTo(0.7);
});

it('S2: reaches the configured limits with Home and End', async () => {
  mount(split);
  await expect.element(handle()).toBeVisible();
  (handle().element() as HTMLElement).focus();
  await userEvent.keyboard('{End}');
  await expect.element(handle()).toHaveAttribute('aria-valuenow', '70');
  await userEvent.keyboard('{Home}');
  await expect.element(handle()).toHaveAttribute('aria-valuenow', '30');
});

it('S3: exposes the separator orientation, value and controlled pane', async () => {
  const host = mount(split);
  await expect.element(handle()).toHaveAttribute('aria-valuenow', '40');
  await expect.element(handle()).toHaveAttribute('aria-orientation', 'vertical');
  expect(
    host.shadowRoot?.getElementById(required(handle().element().getAttribute('aria-controls'))),
  ).toBe(host.shadowRoot?.querySelector('[part="start"]'));
  await expectAccessible(fixture);
});

it('S4: paints the reassigned handle grip ink', async () => {
  const host = mount(split);
  host.style.setProperty('--ki-split-panel-grip-color', 'rgb(33, 54, 80)');
  await expect.element(handle()).toBeVisible();
  expect(
    getComputedStyle(required(required(host.shadowRoot).querySelector('[part="grip"]')))
      .backgroundColor,
  ).toBe('rgb(33, 54, 80)');
});

it('keeps the resize icon the same size when the pane text grows', async () => {
  const host = mount(split);
  const trigger = page.getByRole('button', { name: 'Resize options' });
  await expect.element(trigger).toBeVisible();
  const button = trigger.element();
  const icon = required(button.querySelector('ki-icon'));
  const originalWidth = icon.getBoundingClientRect().width;
  expect(originalWidth).toBeGreaterThan(0);

  host.style.fontSize = '2em';

  expect(getComputedStyle(button).fontFamily).toBe(getComputedStyle(host).fontFamily);
  expect(icon.getBoundingClientRect().width).toBe(originalWidth);
});

it('S5: collapses and restores the primary pane without losing its expanded ratio', async () => {
  mount(split);
  await expect.element(handle()).toBeVisible();
  (handle().element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  await expect.element(handle()).toHaveAttribute('aria-valuenow', '0');
  await expect.element(page.getByText('Tickets')).not.toBeVisible();
  await userEvent.keyboard('{Enter}');
  await expect.element(handle()).toHaveAttribute('aria-valuenow', '40');
  await expect.element(page.getByText('Tickets')).toBeVisible();
});

it('resizes stacked panes in larger steps with Shift and the vertical arrows', async () => {
  const host = mount(split);
  host.setAttribute('orientation', 'vertical');
  await expect.element(handle()).toHaveAttribute('aria-orientation', 'horizontal');
  (handle().element() as HTMLElement).focus();
  await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
  await expect.element(handle()).toHaveAttribute('aria-valuenow', '50');
  const primary = required(host.shadowRoot?.querySelector('[part="start"]'));
  const secondary = required(host.shadowRoot?.querySelector('[part="end"]'));
  expect(primary.getBoundingClientRect().height).toBeCloseTo(
    secondary.getBoundingClientRect().height,
  );
});

it('S6: chooses every labeled preset and collapses or restores either pane by clicks alone', async () => {
  const host = mount(
    split.replace(
      'min="30" max="70"',
      'min="15" max="90" minimum-label="Smallest" position-25-label="Quarter" menu-label="Split options"',
    ),
  );
  const detail = vi.fn();
  host.addEventListener('ki-resize', (event) => {
    detail((event as CustomEvent<unknown>).detail);
  });
  const trigger = page.getByRole('button', { name: 'Split options' });
  await expect.element(trigger).toBeVisible();
  const button = trigger.element().getBoundingClientRect();
  const separator = handle().element().getBoundingClientRect();
  expect(separator.height).toBeGreaterThanOrEqual(24);
  expect(separator.top).toBeGreaterThanOrEqual(button.bottom - 0.1);
  const choose = async (label: string) => {
    await trigger.click();
    await page.getByRole('menuitem', { name: label, exact: true }).click();
  };
  for (const [label, value] of [
    ['Smallest', '15'],
    ['Quarter', '25'],
    ['50%', '50'],
    ['75%', '75'],
    ['Maximum', '90'],
  ]) {
    await choose(required(label));
    await expect.element(handle()).toHaveAttribute('aria-valuenow', required(value));
  }
  await choose('Collapse start pane');
  await expect.element(page.getByText('Tickets')).not.toBeVisible();
  expect(detail).toHaveBeenLastCalledWith({ position: 90, collapsed: true });
  await choose('Restore start pane');
  await expect.element(handle()).toHaveAttribute('aria-valuenow', '90');
  await choose('Collapse end pane');
  await expect.element(page.getByText('Details')).not.toBeVisible();
  expect(detail).toHaveBeenLastCalledWith({ position: 90, collapsed: false, endCollapsed: true });
  await choose('Restore end pane');
  await expect.element(page.getByText('Details')).toBeVisible();
  expect(detail).toHaveBeenLastCalledWith({ position: 90, collapsed: false });
});

it.each([
  { pane: 'start', key: 'Home', value: '0', content: 'Tickets' },
  { pane: 'end', key: 'End', value: '100', content: 'Details' },
])(
  'moves focus out of the zero-sized $pane pane and excludes it from Tab',
  async ({ pane, key, value, content }) => {
    const host = mount(
      split
        .replace('min="30" max="70"', 'min="0" max="100"')
        .replace(
          '<section>Tickets</section><section>Details</section>',
          '<input aria-label="Tickets"><input aria-label="Details">',
        ),
    );
    const before = document.createElement('input');
    const after = document.createElement('input');
    host.before(before);
    host.after(after);
    const separator = handle();
    await expect.element(separator).toBeVisible();
    const field = page.getByRole('textbox', { name: content });
    const input = field.element() as HTMLElement;
    input.focus();
    expect(document.activeElement).toBe(input);
    host.setAttribute('position', value);
    await expect.element(separator).toHaveAttribute('aria-valuenow', value);
    expect(host.shadowRoot?.activeElement).toBe(separator.element());
    expect(input.checkVisibility()).toBe(false);

    host.setAttribute('position', '40');
    await expect.element(field).toBeVisible();
    // Consumers can set the display of a pane through its public part.
    const paneStyles = document.createElement('style');
    paneStyles.textContent = `ki-split-panel::part(${pane}) { display: block; }`;
    fixture.append(paneStyles);
    (separator.element() as HTMLElement).focus();
    await userEvent.keyboard('{' + key + '}');
    await expect.element(separator).toHaveAttribute('aria-valuenow', value);
    const tab = { shift: pane === 'start' };
    await userEvent.tab(tab);
    const menuTrigger = page.getByRole('button', { name: 'Resize options' }).element();
    if (host.shadowRoot?.activeElement === menuTrigger) await userEvent.tab(tab);
    const outside = pane === 'start' ? before : after;
    expect(document.activeElement).toBe(outside);
    input.focus();
    expect(document.activeElement).toBe(outside);
  },
);

it.each(['dir="rtl"', 'style="direction:rtl"'])(
  'follows rendered RTL for both keyboard and drag under %s',
  async (direction) => {
    const host = mount('<div ' + direction + '>' + split + '</div>');
    const separator = handle();
    await expect.element(separator).toBeVisible();
    (separator.element() as HTMLElement).focus();
    const rect = () => separator.element().getBoundingClientRect();
    const before = rect().x;
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(separator).toHaveAttribute('aria-valuenow', '38');
    expect(rect().x).toBeGreaterThan(before);
    const target = rect().x + rect().width / 2 + 12 - host.getBoundingClientRect().x;
    await userEvent.dragAndDrop(separator, host, {
      targetPosition: { x: target, y: rect().height / 2 },
    });
    await expect
      .poll(() => Number(separator.element().getAttribute('aria-valuenow')))
      .toBeLessThan(38);
  },
);

it.each([false, true])(
  'rolls back a captured drag when returning to the origin or disconnecting (disconnect=%s)',
  async (disconnect) => {
    const host = mount(split.replace(' position=', ' collapsed position='));
    const separator = handle();
    await expect.element(separator).toHaveAttribute('aria-valuenow', '0');
    const control = separator.element();
    const resize = vi.fn();
    host.addEventListener('ki-resize', resize);
    const { setMousePressed } = commands as unknown as {
      setMousePressed: (selector: string | null) => Promise<void>;
    };
    let pointer: PointerEvent | undefined;
    control.addEventListener(
      'pointerdown',
      (event) => {
        pointer = event as PointerEvent;
      },
      { once: true },
    );
    await setMousePressed('ki-split-panel [part="separator"]');
    try {
      const { pointerId, clientX } = required(pointer);
      const move = (offset: number) =>
        control.dispatchEvent(
          new PointerEvent('pointermove', { pointerId, clientX: clientX + offset }),
        );
      move(80);
      await expect.element(separator).toHaveAttribute('aria-valuenow', '30');
      if (disconnect) {
        host.remove();
        fixture.append(host);
      } else {
        move(0);
      }
    } finally {
      await setMousePressed(null);
    }
    await expect.element(separator).toHaveAttribute('aria-valuenow', '0');
    expect(host).toHaveAttribute('position', '40');
    expect(resize).not.toHaveBeenCalled();
  },
);

it('exposes an exact fractional value inside the accessible range', async () => {
  mount(split.replace('max="70" position="40"', 'max="70.008" position="70.008"'));
  await expect.element(handle()).toHaveAttribute('aria-valuemax', '70.008');
  await expect.element(handle()).toHaveAttribute('aria-valuenow', '70.008');
});

it('assigns a moved nested splitter to its new first pane and preserves authored slots', async () => {
  mount(
    '<ki-split-panel id="from"><div>Other</div><ki-split-panel id="nested"><div>A</div><div>B</div></ki-split-panel></ki-split-panel><ki-split-panel id="to"><div slot="end">Authored end</div></ki-split-panel>',
  );
  const nested = required(fixture.querySelector('#nested'));
  const from = required(fixture.querySelector('#from'));
  const to = required(fixture.querySelector('#to'));
  const authoredEnd = required(to.querySelector(':scope > [slot="end"]'));
  const nestedEnd = required(nested.lastElementChild);
  await expect
    .poll(() =>
      from.shadowRoot?.querySelector<HTMLSlotElement>('slot[name="end"]')?.assignedElements(),
    )
    .toEqual([nested]);
  to.prepend(nested);
  await expect
    .poll(() =>
      to.shadowRoot
        ?.querySelector<HTMLSlotElement>('slot[name="start"]')
        ?.assignedElements({ flatten: true }),
    )
    .toEqual([nested]);
  await expect
    .poll(() =>
      to.shadowRoot?.querySelector<HTMLSlotElement>('slot[name="end"]')?.assignedElements(),
    )
    .toEqual([authoredEnd]);
  expect(
    nested.shadowRoot?.querySelector<HTMLSlotElement>('slot[name="end"]')?.assignedElements(),
  ).toEqual([nestedEnd]);
});
