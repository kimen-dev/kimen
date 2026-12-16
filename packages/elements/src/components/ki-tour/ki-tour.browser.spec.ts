import { required } from '../../../browser-tests/display-structure';
import { expectFocusRing, expectTextWeight } from '../../../browser-tests/design-rules';
// @spec:199-ki-tour
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectFocused } from '../../../browser-tests/release-focus';
import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement as define0 } from '../../../dist/components/ki-tour.js';

import { defineCustomElement as defineDialog } from '../../../dist/components/ki-dialog.js';

import type { KiTourEndDetail, KiTourStepChangeDetail } from './ki-tour';

const styles = document.createElement('style');
const fixture = document.createElement('main');
const media = commands as unknown as {
  emulateReducedMotion: (value: 'reduce' | null) => Promise<void>;
};
const clock = commands as unknown as {
  installClock: () => Promise<void>;
  pauseClock: () => Promise<void>;
  fastForwardClock: (milliseconds: number) => Promise<void>;
  resumeClock: () => Promise<void>;
};

beforeAll(() => {
  define0();
  defineDialog();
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

function mount() {
  fixture.innerHTML = `<button type="button" id="create">Create</button>
    <button type="button" id="import">Import</button><ki-tour></ki-tour>`;
  const tour = fixture.querySelector('ki-tour');
  if (!tour) throw new Error('Missing fixture tour.');
  tour.steps = [
    { target: 'create', heading: 'Create a run', body: 'Start a new run.' },
    { target: 'import', heading: 'Import data', body: 'Choose a CSV.' },
  ];
  return tour;
}

const importDialog = () => page.getByRole('dialog', { name: 'Import data' });

it('S1: opens before hydration and moves the spotlight to the next target', async () => {
  const tour = mount();
  tour.open = true;
  await page.getByRole('button', { name: 'Next' }).click();
  await expect.element(importDialog().getByText('Step 2 of 2')).toBeVisible();
  const target = page.getByRole('button', { name: 'Import', exact: true }).element();
  expectSpotlight(tour, target);
});

it('S2: Escape restores focus to the current target', async () => {
  const tour = mount();
  tour.current = 1;
  tour.open = true;
  await expectFocused(importDialog());
  await userEvent.keyboard('{Escape}');
  await expectFocused(page.getByRole('button', { name: 'Import', exact: true }));
  await expect.element(importDialog()).not.toBeInTheDocument();
  expect(tour.open).toBe(false);
});

it('S3: exposes a non-modal step with an accessible description and progress', async () => {
  const tour = mount();
  tour.current = 1;
  tour.open = true;
  await expect.element(importDialog()).toHaveAccessibleDescription('Choose a CSV. Step 2 of 2');
  await expect.element(importDialog()).not.toHaveAttribute('aria-modal', 'true');
  await expect.element(importDialog().getByText('Step 2 of 2')).toBeVisible();
  await expect
    .element(importDialog().getByRole('img', { name: 'Tour progress, 2 / 2' }))
    .toBeVisible();
  await expectAccessible(fixture);
});

it('S4: uses the overridden step panel background', async () => {
  const tour = mount();
  const color = 'rgb(225, 238, 241)';
  tour.style.setProperty('--ki-tour-panel-bg', color);
  try {
    await media.emulateReducedMotion('reduce');
    tour.open = true;
    const step = page.getByRole('dialog', { name: 'Create a run' });
    await expect.element(step).toBeVisible();
    expect(getComputedStyle(step.element()).backgroundColor).toBe(color);
  } finally {
    await media.emulateReducedMotion(null);
  }
});

it.each(['ltr', 'rtl'])('keeps the focused step inside a 320px viewport in %s', async (dir) => {
  const original = [window.innerWidth, window.innerHeight] as const;
  try {
    await page.viewport(320, 800);
    fixture.dir = dir;
    const tour = mount();
    await userEvent.keyboard('{Tab}');
    tour.open = true;
    const step = page.getByRole('dialog', { name: 'Create a run' });
    await expectFocused(step);
    const panel = step.element();
    expectFocusRing(panel);
    const { left, right, top, bottom } = panel.getBoundingClientRect();
    expect(left).toBeGreaterThanOrEqual(4);
    expect(right).toBeLessThanOrEqual(316);
    expect(top).toBeGreaterThanOrEqual(4);
    expect(bottom).toBeLessThanOrEqual(796);
  } finally {
    fixture.removeAttribute('dir');
    await page.viewport(...original);
  }
});

it('keeps the step elevation when entry focus adds a glow', async () => {
  const tour = mount();
  await userEvent.keyboard('{Tab}');
  tour.open = true;
  const step = page.getByRole('dialog', { name: 'Create a run' });
  await expectFocused(step);
  const panel = step.element();
  expectFocusRing(panel);
  const withGlow = getComputedStyle(panel).boxShadow;

  const skip = step.getByRole('button', { name: 'Skip tour' });
  (skip.element() as HTMLElement).focus();
  await expectFocused(skip);
  const elevation = getComputedStyle(panel).boxShadow;
  expect(elevation).not.toBe('none');
  expect(withGlow).not.toBe(elevation);
  expect(withGlow).toContain(elevation);
});

it('S5: skips a missing target', async () => {
  const tour = mount();
  fixture.querySelector('#create')?.remove();
  tour.open = true;
  await expect.element(importDialog()).toBeVisible();
  expect(tour.current).toBe(1);
});

it('S6: reports skipping the tour', async () => {
  const tour = mount();
  const report = vi.fn();
  tour.addEventListener('ki-tour-end', (event: CustomEvent<KiTourEndDetail>) => {
    report(event.detail);
  });
  tour.open = true;
  await page.getByRole('button', { name: 'Skip tour' }).click();
  expect(report).toHaveBeenCalledExactlyOnceWith({ reason: 'skip', current: 0 });
});

it('S7: returns to the preceding step and reports its target', async () => {
  const tour = mount();
  const report = vi.fn();
  tour.addEventListener('ki-step-change', (event: CustomEvent<KiTourStepChangeDetail>) => {
    report(event.detail);
  });
  tour.current = 1;
  tour.open = true;
  await page.getByRole('button', { name: 'Back' }).click();
  await expect.element(page.getByRole('dialog', { name: 'Create a run' })).toBeVisible();
  expect(report).toHaveBeenCalledExactlyOnceWith({ current: 0, target: 'create' });
  expectSpotlight(tour, page.getByRole('button', { name: 'Create', exact: true }).element());
});

it('S8: finishes the final step and reports completion', async () => {
  const tour = mount();
  const report = vi.fn();
  tour.addEventListener('ki-tour-end', (event: CustomEvent<KiTourEndDetail>) => {
    report(event.detail);
  });
  tour.current = 1;
  tour.open = true;
  await page.getByRole('button', { name: 'Finish' }).click();
  expect(report).toHaveBeenCalledExactlyOnceWith({ reason: 'finish', current: 1 });
  await expect.element(importDialog()).not.toBeInTheDocument();
});

function expectSpotlight(tour: HTMLKiTourElement, target: Element): void {
  const spotlight = tour.shadowRoot?.querySelector('[part="spotlight"]');
  expect(spotlight?.matches(':popover-open')).toBe(true);
  const actual = spotlight?.getBoundingClientRect();
  const expected = target.getBoundingClientRect();
  for (const edge of ['left', 'top', 'right', 'bottom'] as const) {
    expect(actual?.[edge]).toBeCloseTo(expected[edge], 1);
  }
}

it('S9: defers a sibling tour anchored inside a modal and resumes when the modal closes', async () => {
  fixture.innerHTML =
    '<dialog><button id="modal-target" type="button">Modal target</button></dialog><ki-tour></ki-tour>';
  const modal = fixture.querySelector('dialog');
  const target = fixture.querySelector('button');
  const tour = fixture.querySelector('ki-tour');
  if (!modal || !target || !tour) throw new Error('Missing fixture');
  // Keep the target visible after close so the deferred step can resume.
  modal.style.display = 'block';
  modal.showModal();
  tour.steps = [{ target: 'modal-target', heading: 'Tour target', body: 'Instructions' }];
  tour.open = true;
  const panel = page.getByRole('dialog', { name: 'Tour target' });
  await expect.poll(() => tour.shadowRoot?.querySelector('[part="panel"]')).toBeTruthy();
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        resolve();
      });
    });
  });
  expect(tour.open).toBe(true);
  expect(tour.shadowRoot?.querySelector('[part="panel"]')?.matches(':popover-open')).toBe(false);
  modal.close();
  await expectFocused(panel);
});

it('S10: dismisses the tour before its modal when Escape is pressed on the spotlighted target', async () => {
  fixture.innerHTML =
    '<ki-dialog heading="Settings"><button id="modal-target" type="button">Modal target</button><ki-tour></ki-tour></ki-dialog>';
  const modal = fixture.querySelector('ki-dialog');
  const tour = fixture.querySelector('ki-tour');
  if (!modal || !tour) throw new Error('Missing fixture');
  modal.open = true;
  const target = page.getByRole('button', { name: 'Modal target' });
  await expect.element(target).toBeVisible();
  // The dialog starts at opacity zero, which Playwright still considers visible.
  await expect.poll(() => target.query()?.checkVisibility({ opacityProperty: true })).toBe(true);
  tour.steps = [{ target: 'modal-target', heading: 'Tour target', body: 'Instructions' }];
  tour.open = true;
  const panel = page.getByRole('dialog', { name: 'Tour target' });
  await expectFocused(panel);
  await target.click();
  await expectFocused(target);
  await userEvent.keyboard('{Escape}');
  await expect.element(panel).not.toBeInTheDocument();
  expect(modal.open).toBe(true);
  await expectFocused(target);
});

it('S14: samples an open step once per frame and moves its panel and spotlight together', async () => {
  const tour = mount();
  const target = page.getByRole('button', { name: 'Create', exact: true }).element() as HTMLElement;
  target.style.cssText = 'position:fixed;left:140px;top:56px';
  tour.open = true;
  await expect.element(page.getByRole('dialog', { name: 'Create a run' })).toBeVisible();
  expectSpotlight(tour, target);
  const panel = tour.shadowRoot?.querySelector('[part="panel"]');
  if (!panel) throw new Error('Missing fixture panel.');
  const initialPanel = panel.getBoundingClientRect();
  const nextFrame = async () => await new Promise((resolve) => requestAnimationFrame(resolve));
  await nextFrame();
  await nextFrame();
  const reads = vi.spyOn(target, 'getBoundingClientRect');
  try {
    for (let frame = 0; frame < 8; frame++) await nextFrame();
    expect(reads).toHaveBeenCalledTimes(8);
  } finally {
    reads.mockRestore();
  }

  target.style.transform = 'translate(32px, 24px)';
  await expect.poll(() => panel.getBoundingClientRect().top - initialPanel.top).toBeCloseTo(24);
  await expect
    .poll(() => {
      const spotlight = tour.shadowRoot?.querySelector('[part="spotlight"]');
      return spotlight?.getBoundingClientRect().left;
    })
    .toBeCloseTo(target.getBoundingClientRect().left);
  expectSpotlight(tour, target);
});

it('S14: follows a transformed ancestor and advances after the live target is removed', async () => {
  const tour = mount();
  const target = page.getByRole('button', { name: 'Create', exact: true }).element();
  const wrapper = document.createElement('div');
  wrapper.style.cssText = 'transition:transform 150ms linear';
  target.before(wrapper);
  wrapper.append(target);
  tour.open = true;
  const panel = page.getByRole('dialog', { name: 'Create a run' });
  await expectFocused(panel);
  expectSpotlight(tour, target);
  const before = target.getBoundingClientRect().left;
  wrapper.style.transform = 'translateX(100px)';
  await expect.poll(() => target.getBoundingClientRect().left - before).toBeCloseTo(100, 0);
  await expect
    .poll(() => {
      const spotlight = tour.shadowRoot?.querySelector('[part="spotlight"]');
      return Math.abs(
        (spotlight?.getBoundingClientRect().left ?? 0) - target.getBoundingClientRect().left,
      );
    })
    .toBeLessThan(0.1);
  expectSpotlight(tour, target);
  const next = page.getByRole('button', { name: 'Next' });
  (next.element() as HTMLElement).focus();
  await expectFocused(next);
  const replacement = page.getByRole('button', { name: 'Import', exact: true }).element();
  const focused = vi.fn(() => {
    expectSpotlight(tour, replacement);
  });
  panel.element().addEventListener('focus', focused);
  target.remove();
  await expectFocused(importDialog());
  expect(focused).toHaveBeenCalledOnce();
  expectSpotlight(tour, replacement);
});

it.each(['hidden', 'clipped'])('S17: ends when the active target becomes %s', async (mode) => {
  const tour = mount();
  tour.steps = [{ target: 'create', heading: 'Create a run', body: 'Start a new run.' }];
  const target = page.getByRole('button', { name: 'Create', exact: true }).element();
  const scroller = document.createElement('div');
  scroller.style.cssText = 'overflow:auto;block-size:60px';
  const spacer = document.createElement('div');
  spacer.style.blockSize = '240px';
  target.before(scroller);
  scroller.append(target, spacer);
  const ended = vi.fn<(event: CustomEvent<KiTourEndDetail>) => void>();
  tour.addEventListener('ki-tour-end', ended);
  tour.open = true;
  await expectFocused(page.getByRole('dialog', { name: 'Create a run' }));
  if (mode === 'hidden') {
    const sheet = document.createElement('style');
    sheet.textContent = '.tour-hidden { visibility: hidden }';
    fixture.append(sheet);
    target.classList.add('tour-hidden');
  } else scroller.scrollTop = 100;
  await expect.poll(() => tour.open).toBe(false);
  expect(ended.mock.calls[0]?.[0].detail).toEqual({ reason: 'unavailable', current: 0 });
});

function mountInitiallyOpen() {
  fixture.innerHTML = `<input aria-label="Page search">
    <button id="create" type="button" style="display:none">Create</button>`;
  const search = fixture.querySelector('input');
  const target = fixture.querySelector('button');
  if (!search || !target) throw new Error('Missing tour fixture controls.');
  search.focus();
  fixture.insertAdjacentHTML(
    'beforeend',
    `<ki-tour open>
      <ki-tour-step for="create" heading="Create a run">Start a new run.</ki-tour-step>
    </ki-tour>`,
  );
  const tour = fixture.querySelector('ki-tour');
  if (!tour) throw new Error('Missing fixture tour.');
  return { tour, target, search };
}

function moveWaitingTour(tour: HTMLElement): void {
  const destination = document.createElement('div');
  fixture.append(destination);
  destination.append(tour);
}

it.each([
  ['S15', 'in place', false],
  ['S15 S18', 'after the application moves it', true],
] as const)(
  '%s: opens a declarative tour %s when its target gains layout',
  async (_id, _mode, move) => {
    const { tour, target, search } = mountInitiallyOpen();
    const ended = vi.fn();
    tour.addEventListener('ki-tour-end', ended);
    const panel = page.getByRole('dialog', { name: 'Create a run' });

    await expect.poll(() => tour.shadowRoot?.querySelector('[part="panel"]')).toBeTruthy();
    expect(tour.open).toBe(true);
    expect(target.getBoundingClientRect().width).toBe(0);
    expect(tour.shadowRoot?.querySelector('[part="panel"]')?.matches(':popover-open')).toBe(false);
    if (move) {
      moveWaitingTour(tour);
      expect(tour.open).toBe(true);
    }
    // The tracking frame must see layout return, since the observer ignores style changes.
    target.style.removeProperty('display');
    expect(target.getBoundingClientRect().width).toBeGreaterThan(0);

    await expect.element(panel).toBeVisible();
    expectSpotlight(tour, target);
    expect(document.activeElement).toBe(search);
    expect(ended).not.toHaveBeenCalled();
  },
);

it.each([
  ['S16', 'in place', false],
  ['S16 S18', 'after the application moves it', true],
] as const)(
  '%s: expires once at the original deadline %s with frames suspended',
  async (_id, _mode, move) => {
    try {
      await clock.installClock();
    } catch {
      // Another spec may already have installed the shared page clock.
    }
    await clock.pauseClock();
    const frames: FrameRequestCallback[] = [];
    const requestFrame = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        frames.push(callback);
        return 0;
      });
    try {
      const { tour, target, search } = mountInitiallyOpen();
      const ended = vi.fn<(detail: KiTourEndDetail) => void>();
      tour.addEventListener('ki-tour-end', (event: CustomEvent<KiTourEndDetail>) => {
        ended(event.detail);
      });
      // Let Stencil render at the paused time. Further tracking frames stay queued.
      await expect
        .poll(() => {
          for (const frame of frames.splice(0)) frame(performance.now());
          return tour.shadowRoot?.querySelector('[part="panel"]');
        })
        .toBeTruthy();
      expect(frames.length).toBeGreaterThan(0);

      await clock.fastForwardClock(600);
      if (move) moveWaitingTour(tour);
      await clock.fastForwardClock(399);
      expect(tour.open).toBe(true);
      expect(ended).not.toHaveBeenCalled();

      await clock.fastForwardClock(1);
      expect(tour.open).toBe(false);
      expect(ended).toHaveBeenCalledExactlyOnceWith({ reason: 'unavailable', current: 0 });

      target.style.removeProperty('display');
      expect(target.getBoundingClientRect().width).toBeGreaterThan(0);
      await clock.fastForwardClock(1000);
      expect(tour.open).toBe(false);
      expect(ended).toHaveBeenCalledTimes(1);
      expect(document.activeElement).toBe(search);
    } finally {
      requestFrame.mockRestore();
      for (const frame of frames) window.requestAnimationFrame(frame);
      await clock.resumeClock();
    }
  },
);

it('announces the true position and total in a long tour', async () => {
  const tour = mount();
  tour.steps = Array.from({ length: 21 }, (_, index) => ({
    target: 'import',
    heading: `Import ${String(index + 1)}`,
    body: 'Choose a CSV.',
  }));
  tour.current = 20;
  tour.open = true;
  const panel = page.getByRole('dialog', { name: 'Import 21' });
  await expect.element(panel).toHaveAccessibleDescription('Choose a CSV. Step 21 of 21');
  await expect.element(panel.getByRole('img')).not.toBeInTheDocument();
});

it('S11: a tour opened by markup preserves page focus', async () => {
  fixture.innerHTML =
    '<input aria-label="Page search"><button type="button" id="create">Create</button>';
  const search = fixture.querySelector('input');
  search?.focus();
  fixture.insertAdjacentHTML(
    'beforeend',
    `<ki-tour open>
      <ki-tour-step for="create" heading="Create a run">Start a new run.</ki-tour-step>
    </ki-tour>`,
  );

  await expect.element(page.getByRole('dialog', { name: 'Create a run' })).toBeVisible();
  expect(document.activeElement).toBe(search);
});

it('S12: a tour opened by application code keeps its focus request through a DOM move', async () => {
  const tour = mount();
  const destination = document.createElement('div');
  fixture.append(destination);
  await expect.poll(() => Boolean(tour.shadowRoot?.querySelector('[part="panel"]'))).toBe(true);
  const trigger = page.getByRole('button', { name: 'Create', exact: true });
  (trigger.element() as HTMLElement).focus();

  tour.open = true;
  destination.append(tour);

  await expectFocused(page.getByRole('dialog', { name: 'Create a run' }));
  await userEvent.keyboard('{Escape}');
  await expectFocused(trigger);
});

it('S11: a tour set to open before its first connection preserves page focus', async () => {
  fixture.innerHTML =
    '<input aria-label="Page search"><button type="button" id="create">Create</button>';
  const search = fixture.querySelector('input');
  search?.focus();
  const tour = document.createElement('ki-tour');
  tour.steps = [{ target: 'create', heading: 'Create a run', body: 'Start a new run.' }];
  tour.open = true;
  fixture.append(tour);

  await expect.element(page.getByRole('dialog', { name: 'Create a run' })).toBeVisible();
  expect(document.activeElement).toBe(search);
});

it('S1 S7: positions the spotlight on each target before entry focus', async () => {
  const tour = mount();
  const root = tour.shadowRoot;
  if (!root) throw new Error('Missing tour shadow root');
  const visits: { actual: DOMRect | undefined; target: DOMRect | undefined }[] = [];
  root.addEventListener('focusin', (event) => {
    const focused = event.composedPath()[0];
    if (!(focused instanceof Element) || !focused.matches('[part~="panel"]')) return;
    visits.push({
      actual: root.querySelector('[part="spotlight"]')?.getBoundingClientRect(),
      target: fixture
        .querySelector(tour.current === 0 ? '#create' : '#import')
        ?.getBoundingClientRect(),
    });
  });
  tour.open = true;
  await expectFocused(page.getByRole('dialog', { name: 'Create a run' }));
  const advance = page.getByRole('button', { name: 'Next' });
  (advance.element() as HTMLElement).focus();
  await expectFocused(advance);
  await userEvent.keyboard('{Enter}');
  await expectFocused(importDialog());
  const back = page.getByRole('button', { name: 'Back' });
  (back.element() as HTMLElement).focus();
  await expectFocused(back);
  await userEvent.keyboard('{Enter}');
  await expectFocused(page.getByRole('dialog', { name: 'Create a run' }));

  expect(visits).toHaveLength(3);
  for (const { actual, target } of visits) {
    if (!actual || !target) throw new Error('Expected the spotlight and its target');
    for (const edge of ['left', 'top', 'right', 'bottom'] as const) {
      expect(actual[edge]).toBeCloseTo(target[edge], 1);
    }
  }
});

it('S1 S7: brings a shared target back into view on Next and Back', async () => {
  const tour = mount();
  const target = fixture.querySelector<HTMLButtonElement>('#create');
  if (!target) throw new Error('Missing fixture target.');
  const pane = document.createElement('div');
  pane.style.cssText = 'block-size:96px;overflow:auto;overflow-anchor:none';
  const track = document.createElement('div');
  track.style.cssText = 'box-sizing:border-box;block-size:280px;padding-block-start:48px';
  target.style.blockSize = '40px';
  target.before(pane);
  pane.append(track);
  track.append(target);
  tour.steps = [
    { target: 'create', heading: 'Create a run', body: 'Start a new run.' },
    { target: 'create', heading: 'Name the run', body: 'Give it a name.' },
  ];
  tour.open = true;
  await expectFocused(page.getByRole('dialog', { name: 'Create a run' }));

  for (const [action, heading] of [
    ['Next', 'Name the run'],
    ['Back', 'Create a run'],
  ] as const) {
    pane.scrollTop = 68;
    const gap = () => target.getBoundingClientRect().top - pane.getBoundingClientRect().top;
    expect(gap()).toBeCloseTo(-20);
    const button = page.getByRole('button', { name: action });
    (button.element() as HTMLElement).focus({ preventScroll: true });
    await userEvent.keyboard('{Enter}');
    await expectFocused(page.getByRole('dialog', { name: heading }));
    expect(gap()).toBeGreaterThanOrEqual(-0.5);
    expectSpotlight(tour, target);
  }
});

it('S12 S13: synchronous removal during entry focus releases every target observation', async () => {
  const tour = mount();
  const target = fixture.querySelector('#create');
  const observed = new Set<IntersectionObserver>();
  const releases = vi.spyOn(IntersectionObserver.prototype, 'disconnect');
  class TrackingObserver extends IntersectionObserver {
    override observe(node: Element): void {
      if (node === target) observed.add(this);
      super.observe(node);
    }
  }
  vi.stubGlobal('IntersectionObserver', TrackingObserver);
  const remove = vi.fn((event: FocusEvent) => {
    expect(event.composedPath()[0]).toBe(tour.shadowRoot?.querySelector('[part="panel"]'));
    tour.remove();
  });
  tour.addEventListener('focusin', remove, { once: true });
  try {
    tour.open = true;
    await expect.poll(() => remove.mock.calls.length).toBe(1);
    expect(tour.isConnected).toBe(false);
    expect(tour.shadowRoot?.querySelector('[part="spotlight"]')?.matches(':popover-open')).toBe(
      false,
    );
    expect(observed.size).toBeGreaterThan(0);
    for (const observer of observed) expect(releases.mock.contexts).toContain(observer);
  } finally {
    tour.remove();
    vi.unstubAllGlobals();
    releases.mockRestore();
  }
});

it('S19 uses the onmars body text weight', async () => {
  const host = mount();
  host.open = true;
  await expect.poll(() => host.shadowRoot?.querySelector('[part="body"]')).toBeTruthy();
  expectTextWeight(required(host.shadowRoot?.querySelector('[part="body"]')), 'body');
});

it('S3 keeps the step heading stronger than its reading text', async () => {
  const tour = mount();
  tour.open = true;
  await expect.element(page.getByRole('dialog', { name: 'Create a run' })).toBeVisible();
  const heading = tour.shadowRoot?.querySelector('[part="heading"]');
  const body = tour.shadowRoot?.querySelector('[part="body"]');
  if (!heading || !body) throw new Error('Missing tour text');
  expect(getComputedStyle(body).fontWeight).toBe('500');
  expect(Number(getComputedStyle(heading).fontWeight)).toBeGreaterThan(500);
});
