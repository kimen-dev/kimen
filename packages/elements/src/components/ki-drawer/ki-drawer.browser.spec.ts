// @spec:103-ki-drawer
import { browserCheckApplies } from '../../../browser-tests/suite-applicability';
import material3Css from '@kimen/tokens/css/material3?raw';
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible, parkPointer, settleEntryMotion } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-drawer.js';
import { defineCustomElement as defineInput } from '../../../dist/components/ki-input.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');
const browser = commands as unknown as {
  emulateForcedColors: (mode: 'active' | null) => Promise<void>;
  pressAndReleasePointer: (start: Point, end?: Point) => Promise<void>;
};
interface Point {
  x: number;
  y: number;
}
type Drawer = HTMLElement & {
  close(): Promise<void>;
  show(): Promise<void>;
  open: boolean;
  modal: boolean;
  placement: string;
  size: string;
};
type CloseEvent = CustomEvent<{ reason: string }>;

beforeAll(() => {
  defineInput();
  defineCustomElement();
  styles.textContent = `${tokensCss}\n${material3Css}`;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  fixture.removeAttribute('dir');
  fixture.removeAttribute('data-ki-theme');
  fixture.removeAttribute('style');
  document.documentElement.style.removeProperty('--ki-surface-s1');
  await browser.emulateForcedColors(null);
  await parkPointer();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

function mount(attributes = {}, content = '<p>Incident details</p>'): Drawer {
  const drawer = document.createElement('ki-drawer') as Drawer;
  drawer.setAttribute('heading', 'Edit incident');
  for (const [name, value] of Object.entries<string>(attributes)) {
    drawer.setAttribute(name, value);
  }
  drawer.innerHTML = content;
  fixture.append(drawer);
  return drawer;
}

function part(drawer: Drawer, name: string): HTMLElement {
  const element = drawer.shadowRoot?.querySelector<HTMLElement>(`[part="${name}"]`);
  if (!element) throw new Error(`Drawer did not render the ${name} part`);
  return element;
}

function dialog() {
  return page.getByRole('dialog', { name: 'Edit incident' });
}

function closeButton() {
  return page.getByRole('button', { name: 'Close', exact: true });
}

async function scrimPoint(drawer: Drawer): Promise<Point> {
  await settleEntryMotion();
  const { left, top } = part(drawer, 'dialog').getBoundingClientRect();
  return drawer.placement === 'bottom'
    ? { x: window.innerWidth / 2, y: top / 2 }
    : { x: left / 2, y: window.innerHeight / 2 };
}

async function open(drawer: Drawer): Promise<void> {
  await drawer.show();
  await expect.element(dialog()).toBeVisible();
}

function reasons(drawer: Drawer, veto = false): string[] {
  const seen: string[] = [];
  drawer.addEventListener('ki-close', (event) => {
    const request = event as CloseEvent;
    expect(request.cancelable).toBe(true);
    expect(drawer.open).toBe(true);
    seen.push(request.detail.reason);
    if (veto) request.preventDefault();
  });
  return seen;
}

function swipe(drawer: Drawer, dx: number, dy: number): void {
  const handle = part(drawer, 'handle');
  for (const [type, clientX, clientY] of [
    ['pointerdown', 100, 100],
    ['pointerup', 100 + dx, 100 + dy],
  ] as const) {
    handle.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        pointerId: 1,
        pointerType: 'touch',
        isPrimary: true,
        clientX,
        clientY,
      }),
    );
  }
}

it('S1 opens and closes through reflected state and methods', async () => {
  const drawer = mount();
  await expect.element(dialog()).not.toBeInTheDocument();
  await open(drawer);
  await expect.element(drawer).toHaveAttribute('open');
  await drawer.show();

  await drawer.close();
  await expect.element(dialog()).not.toBeInTheDocument();
  await expect.element(drawer).not.toHaveAttribute('open');

  drawer.setAttribute('open', '');
  await expect.element(dialog()).toBeVisible();
  drawer.removeAttribute('open');
  await expect.element(dialog()).not.toBeInTheDocument();
  expect(drawer.open).toBe(false);
});

it.each([
  ['ltr', 'start', 'left'],
  ['ltr', 'end', 'right'],
  ['rtl', 'start', 'right'],
  ['rtl', 'end', 'left'],
  ['rtl', 'bottom', 'bottom'],
] as const)(
  'S2 places a %s %s drawer at the %s edge and shows its slots',
  async (dir, placement, edge) => {
    fixture.dir = dir;
    const drawer = mount(
      { placement },
      `
    <button slot="header-actions" type="button">Help</button>
    <p>Incident details</p>
    <button slot="footer" type="button">Save</button>
  `,
    );
    await open(drawer);
    await settleEntryMotion();
    const expected = { left: 0, right: window.innerWidth, bottom: window.innerHeight };
    await expect
      .poll(() => Math.abs(part(drawer, 'dialog').getBoundingClientRect()[edge] - expected[edge]))
      .toBeLessThan(0.5);
    await expect.element(page.getByText('Incident details')).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Help' })).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Save' })).toBeVisible();
  },
);

it('S3 S18 leaves a page action usable without a scrim or a close request', async () => {
  const action = document.createElement('button');
  action.textContent = 'Refresh incident list';
  fixture.append(action);
  let clicked = false;
  action.addEventListener('click', () => {
    clicked = true;
  });
  const drawer = mount({ modal: 'false' });
  const seen = reasons(drawer);

  await open(drawer);
  await userEvent.click(action);

  expect(clicked).toBe(true);
  action.focus();
  await expect.element(action).toHaveFocus();
  expect(drawer.open).toBe(true);
  expect(seen).toEqual([]);
  const surface = part(drawer, 'dialog');
  expect(surface.matches(':modal')).toBe(false);
  expect(getComputedStyle(surface, '::backdrop').backgroundColor).toBe('rgba(0, 0, 0, 0)');
  await userEvent.keyboard('{Escape}');
  expect(drawer.open).toBe(true);
  part(drawer, 'close').focus();
  await userEvent.keyboard('{Escape}');
  await expect.element(dialog()).not.toBeInTheDocument();
});

it.each(['end', 'bottom'])(
  'S14 closes a %s drawer on a scrim click and restores the opener focus',
  async (placement) => {
    const trigger = document.createElement('button');
    trigger.textContent = 'Edit incident';
    fixture.append(trigger);
    const drawer = mount({ placement });
    const seen = reasons(drawer);
    const onPageClose = vi.fn();
    const pageRegion = document.createElement('section');
    fixture.append(pageRegion);
    pageRegion.append(trigger, drawer);
    pageRegion.addEventListener('ki-close', onPageClose);
    trigger.addEventListener('click', () => void drawer.show());
    trigger.focus();

    await userEvent.keyboard('{Enter}');
    await expect.element(dialog()).toBeVisible();
    await browser.pressAndReleasePointer(await scrimPoint(drawer));

    expect(seen).toEqual(['backdrop']);
    await expect.element(dialog()).not.toBeInTheDocument();
    await expect.element(drawer).not.toHaveAttribute('open');
    await expect.element(trigger).toHaveFocus();
    expect(part(drawer, 'dialog').matches(':modal')).toBe(false);
    expect(onPageClose).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ target: drawer, cancelable: true, detail: { reason: 'backdrop' } }),
    );
  },
);

it('S15 keeps a modal drawer open when the app vetoes a scrim close request', async () => {
  const drawer = mount();
  const seen = reasons(drawer, true);
  await open(drawer);

  await browser.pressAndReleasePointer(await scrimPoint(drawer));

  expect(seen).toEqual(['backdrop']);
  await expect.element(dialog()).toBeVisible();
  await expect.element(drawer).toHaveAttribute('open');
});

it.each(['inside', 'outside'])('S16 ignores a drag starting %s the sheet', async (origin) => {
  const drawer = mount({}, '<p>Selectable incident details</p>');
  const seen = reasons(drawer);
  await open(drawer);
  const outside = await scrimPoint(drawer);
  const text = page.getByText('Selectable incident details').element();
  const { left, top, height } = text.getBoundingClientRect();
  const inside = { x: left + 5, y: top + height / 2 };

  const [start, end] = origin === 'inside' ? [inside, outside] : [outside, inside];
  await browser.pressAndReleasePointer(start, end);

  expect(seen).toEqual([]);
  await expect.element(dialog()).toBeVisible();
  await expect.element(drawer).toHaveAttribute('open');
});

it('S17 leaves a modal drawer open on a scrim click when close-on-backdrop is false', async () => {
  const drawer = mount({ 'close-on-backdrop': 'false' });
  const seen = reasons(drawer);
  await open(drawer);

  await browser.pressAndReleasePointer(await scrimPoint(drawer));

  expect(seen).toEqual([]);
  await expect.element(dialog()).toBeVisible();
  await expect.element(drawer).toHaveAttribute('open');
});

it('S3 restores modal behavior when the non-modal attribute is removed', async () => {
  const drawer = mount({ modal: 'false' });
  await open(drawer);
  drawer.removeAttribute('modal');

  await expect.poll(() => part(drawer, 'dialog').matches(':modal')).toBe(true);
  expect(drawer.open).toBe(true);
});

it.each([
  ['button', async () => closeButton().click()],
  ['escape', async () => userEvent.keyboard('{Escape}')],
  ['method', async (drawer: Drawer) => drawer.close()],
  [
    'open state',
    (drawer: Drawer) => {
      drawer.removeAttribute('open');
    },
  ],
  [
    'swipe',
    (drawer: Drawer) => {
      swipe(drawer, 4, 80);
    },
  ],
] as const)('S4 allows the application to veto a %s close request', async (source, dismiss) => {
  const drawer = mount({ placement: 'bottom' });
  await open(drawer);
  const seen = reasons(drawer, true);

  await dismiss(drawer);

  expect(seen).toEqual([source === 'open state' ? 'method' : source]);
  await expect.element(dialog()).toBeVisible();
  await expect.element(drawer).toHaveAttribute('open');
});

it('S4 accepts a later close request after the veto is removed', async () => {
  const drawer = mount();
  await open(drawer);
  drawer.addEventListener(
    'ki-close',
    (event) => {
      event.preventDefault();
    },
    { once: true },
  );

  await drawer.close();
  expect(drawer.open).toBe(true);
  await drawer.close();

  expect(drawer.open).toBe(false);
  await expect.element(dialog()).not.toBeInTheDocument();
});

it('S5 closes a bottom sheet on a deliberate downward touch from the handle', async () => {
  const drawer = mount({ placement: 'bottom' });
  await open(drawer);
  const seen = reasons(drawer);
  await expect.element(part(drawer, 'handle')).toBeVisible();

  swipe(drawer, 4, 80);

  expect(seen).toEqual(['swipe']);
  await expect.element(dialog()).not.toBeInTheDocument();
});

it.each([
  [0, 10],
  [90, 50],
  [0, -80],
])('S6 ignores a touch delta of %i × %i', async (dx, dy) => {
  const drawer = mount({ placement: 'bottom' });
  await open(drawer);
  const seen = reasons(drawer);

  swipe(drawer, dx, dy);

  expect(seen).toEqual([]);
  await expect.element(dialog()).toBeVisible();
});

it('S7 focuses a slotted field, wraps Tab and restores the trigger on Escape', async () => {
  const trigger = document.createElement('button');
  trigger.textContent = 'Edit';
  trigger.tabIndex = 0;
  fixture.append(trigger);
  const drawer = mount(
    {},
    `
    <ki-input label="Title"></ki-input>
    <button slot="footer" type="button" tabindex="0">Save</button>
  `,
  );
  const input = drawer.querySelector('ki-input');
  const seen = reasons(drawer);
  const outside = document.createElement('button');
  outside.textContent = 'Outside the drawer';
  outside.tabIndex = 0;
  fixture.append(outside);
  trigger.addEventListener('click', () => {
    void drawer.show();
  });
  trigger.focus();

  await userEvent.keyboard('{Enter}');

  await expect.element(dialog()).toBeVisible();
  const title = page.getByRole('textbox', { name: 'Title' });
  await expect.element(title).toBeVisible();
  await expect.poll(() => input?.shadowRoot?.activeElement).toBe(title.element());
  await userEvent.keyboard('{Tab}');
  await expect.element(page.getByRole('button', { name: 'Save' })).toHaveFocus();
  await userEvent.keyboard('{Tab}');
  // At document level, focus on a shadow button is reported as focus on its host.
  await expect.poll(() => drawer.shadowRoot?.activeElement).toBe(closeButton().element());
  await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
  await expect.element(page.getByRole('button', { name: 'Save' })).toHaveFocus();
  await userEvent.keyboard('{Escape}');

  await expect.element(dialog()).not.toBeInTheDocument();
  await expect.element(trigger).toHaveFocus();
  expect(seen).toEqual(['escape']);
});

it('S7 enters a forwarded field and wraps at both ends of the forwarded slot', async () => {
  const wrapper = document.createElement('div');
  wrapper.innerHTML = '<input slot="field" aria-label="Forwarded field">';
  const root = wrapper.attachShadow({ mode: 'open' });
  root.innerHTML = `<ki-drawer heading="Edit incident"><slot name="field"></slot></ki-drawer>`;
  fixture.append(wrapper);
  const drawer = root.querySelector('ki-drawer') as Drawer;

  await open(drawer);

  const field = page.getByRole('textbox', { name: 'Forwarded field' });
  await expect.element(field).toHaveFocus();
  await userEvent.tab();
  await expect.poll(() => drawer.shadowRoot?.activeElement).toBe(closeButton().element());
  await userEvent.tab({ shift: true });
  await expect.element(field).toHaveFocus();
});

it('S7 honors an autofocus footer action on an initially open drawer', async () => {
  mount({ open: '' }, '<button slot="footer" type="button" autofocus tabindex="0">Cancel</button>');

  await expect.element(dialog()).toBeVisible();
  await expect.element(page.getByRole('button', { name: 'Cancel' })).toHaveFocus();
});

it('S8 closes a bottom sheet via its localized Close button', async () => {
  const drawer = mount({ placement: 'bottom', 'close-label': 'Dismiss sheet' });
  await open(drawer);
  const close = page.getByRole('button', { name: 'Dismiss sheet', exact: true });
  await expect.poll(() => drawer.shadowRoot?.activeElement).toBe(close.element());

  await userEvent.keyboard('{Enter}');

  await expect.element(dialog()).not.toBeInTheDocument();
});

it('S8 restores the default name when the close-label attribute is cleared', async () => {
  const drawer = mount({ 'close-label': 'Dismiss sheet' });
  await open(drawer);

  drawer.removeAttribute('close-label');

  await expect.element(closeButton()).toHaveAccessibleName('Close');
});

it.each([true, false])(
  'S9 exposes the heading and the modality when modal is %s',
  async (modal) => {
    const drawer = mount({ modal: String(modal) });

    await open(drawer);

    await expect.element(dialog()).toHaveAccessibleName('Edit incident');
    expect(part(drawer, 'dialog').getAttribute('aria-modal')).toBe(modal ? 'true' : null);
    await expect.element(closeButton()).toBeVisible();
    await expectAccessible(fixture);
  },
);

it('S10 follows the raised surface and size tokens and accepts an explicit bottom height cap', async () => {
  document.documentElement.style.setProperty('--ki-surface-s1', 'rgb(242, 246, 250)');
  fixture.style.setProperty('--ki-drawer-size', '220px');
  const drawer = mount({}, '<p style="min-block-size:400px">Incident details</p>');

  await open(drawer);
  const surface = part(drawer, 'dialog');
  expect(getComputedStyle(surface).backgroundColor).toBe('rgb(242, 246, 250)');
  await expect.poll(() => surface.getBoundingClientRect().width).toBeCloseTo(220);

  drawer.placement = 'bottom';
  await expect.poll(() => surface.getBoundingClientRect().height).toBeCloseTo(220);

  drawer.size = '160px';
  await expect.poll(() => surface.getBoundingClientRect().height).toBeCloseTo(160);
  await settleEntryMotion();
  expect(surface.getBoundingClientRect().bottom).toBeCloseTo(window.innerHeight, 0);
  const body = part(drawer, 'body');
  expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
  await expect.poll(() => body.tabIndex).toBe(0);
});

if (browserCheckApplies('forced-colors')) {
  it.for(['onmars', 'material3'])(
    'S12 preserves the drawer edge and close affordance in %s forced colors',
    async (theme, test) => {
      await browser.emulateForcedColors('active');
      if (!matchMedia('(forced-colors: active)').matches)
        test.skip('Browser lacks forced-colors emulation');
      fixture.setAttribute('data-ki-theme', theme);
      const drawer = mount();
      drawer.style.setProperty('--ki-drawer-bg-image', 'linear-gradient(red, blue)');

      await open(drawer);

      const surface = getComputedStyle(part(drawer, 'dialog'));
      const close = getComputedStyle(part(drawer, 'close'));
      expect(surface.backgroundImage).toBe('none');
      expect(Number.parseFloat(surface.borderBlockStartWidth)).toBeGreaterThan(0);
      expect(surface.borderBlockStartColor).not.toBe(surface.backgroundColor);
      expect(close.color).not.toBe(close.backgroundColor);
      await expect.element(closeButton()).toBeVisible();
    },
  );
}

it('S19: an initially open non-modal drawer preserves the focused page control', async () => {
  fixture.innerHTML = '<input aria-label="Page search">';
  const search = fixture.querySelector('input');
  search?.focus();
  fixture.insertAdjacentHTML(
    'beforeend',
    '<ki-drawer heading="Filters" open modal="false"><input aria-label="Name"></ki-drawer>',
  );
  const drawer = fixture.querySelector('ki-drawer');
  const dialog = page.getByRole('dialog', { name: 'Filters' });
  await expect.element(dialog).toBeVisible();
  expect(document.activeElement).toBe(search);

  await drawer?.close();
  await expect.element(dialog).not.toBeInTheDocument();
  await drawer?.show();
  await expect.poll(() => drawer?.querySelector('input')?.matches(':focus')).toBe(true);
});

it('S19: calling show on a passively open non-modal drawer requests focus', async () => {
  const drawer = mount({ modal: 'false', open: '' }, '<input aria-label="Name">');
  await expect.element(dialog()).toBeVisible();
  await drawer.show();
  await expect.poll(() => drawer.querySelector('input')?.matches(':focus')).toBe(true);
});

it('S20: a non-modal drawer set to open while detached focuses its field on reconnection', async () => {
  const drawer = mount({ modal: 'false' }, '<input aria-label="Name">');
  const before = document.createElement('input');
  fixture.prepend(before);
  await expect.poll(() => Boolean(drawer.shadowRoot?.querySelector('dialog'))).toBe(true);
  before.focus();
  drawer.remove();
  drawer.open = true;
  fixture.append(drawer);
  await expect.poll(() => drawer.querySelector('input')?.matches(':focus')).toBe(true);
});

it('S1 S19: repeated show requests leave one cancellable focus frame', async () => {
  const drawer = mount(
    { modal: 'false', open: '' },
    '<ki-drawer-test-late-field></ki-drawer-test-late-field>',
  );
  await expect.element(dialog()).toBeVisible();
  const frames = new Set<number>();
  let next = 0;
  const request = vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => {
    frames.add(++next);
    return next;
  });
  const cancel = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
    frames.delete(id);
  });
  try {
    await drawer.show();
    await drawer.show();
    expect(frames.size).toBe(1);
    drawer.remove();
    expect(frames.size).toBe(0);
  } finally {
    drawer.remove();
    request.mockRestore();
    cancel.mockRestore();
  }
});

it('S20 S21: opening before a same-task move transfers entry focus after reconnection', async () => {
  const drawer = mount({ modal: 'false' }, '<input aria-label="Name">');
  const destination = document.createElement('div');
  fixture.append(destination);
  await expect.poll(() => Boolean(drawer.shadowRoot?.querySelector('dialog'))).toBe(true);
  const input = drawer.querySelector('input');
  const visits = vi.fn();
  drawer.addEventListener('focusin', (event) => {
    if (event.composedPath()[0] === input) visits();
  });

  drawer.open = true;
  destination.append(drawer);

  await expect.poll(() => input?.matches(':focus')).toBe(true);
  expect(visits).toHaveBeenCalledOnce();
});
