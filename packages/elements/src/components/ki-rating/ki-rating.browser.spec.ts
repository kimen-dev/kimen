// @spec:120-ki-rating
import { browserCheckApplies } from '../../../browser-tests/suite-applicability';
import '../../../icons/heart.js';

import material3Css from '@kimen/tokens/css/material3?raw';
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, onTestFinished, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { paintContrast } from '../../../browser-tests/contracts';
import { defineAllComponents } from '../../../browser-tests/all-components';
import { reactGuideExample, recordGuideSubmissions } from '../../../browser-tests/doc-react-guide';
import { expectFocused } from '../../../browser-tests/release-focus';

const styles = document.createElement('style');
const fixture = document.createElement('main');
const browserCommands = commands as unknown as {
  ariaSnapshot: (selector: string) => Promise<string>;
  emulateForcedColors: (value: 'active' | null) => Promise<void>;
  emulateReducedMotion: (value: 'reduce' | null) => Promise<void>;
};

beforeAll(() => {
  defineAllComponents();
  styles.textContent = tokensCss + material3Css;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  await parkPointer();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

type RatingElement = HTMLKiRatingElement;

function radio(name: string) {
  return page.getByRole('radio', { name, exact: true });
}

async function mount(html: string, visibleName: string, role: 'radiogroup' | 'img' = 'radiogroup') {
  fixture.innerHTML = html;
  await expect.element(page.getByRole(role, { name: visibleName, exact: true })).toBeVisible();
  const rating = fixture.querySelector<RatingElement>('ki-rating');
  if (!rating?.shadowRoot) throw new Error('Expected a rendered rating');
  return { rating, shadow: rating.shadowRoot };
}

function changes(rating: RatingElement) {
  const events: { value: number }[] = [];
  rating.addEventListener('ki-change', (event) => {
    events.push((event as CustomEvent<{ value: number }>).detail);
  });
  return events;
}

function glyphs(shadow: ShadowRoot) {
  return [...shadow.querySelectorAll<HTMLElement>('[part="glyph"]')];
}

function glyphSvgs(glyph: HTMLElement) {
  return [...glyph.querySelectorAll('ki-icon')]
    .map((icon) => icon.shadowRoot?.querySelector('svg'))
    .filter((svg) => svg != null);
}

function glyphPaint(glyph: HTMLElement) {
  return glyphSvgs(glyph).map((svg) => getComputedStyle(svg));
}

function filledCounts(shadow: ShadowRoot) {
  return glyphs(shadow).map(
    (glyph) => glyphPaint(glyph).filter((style) => style.fill !== 'none').length,
  );
}

function glyphColours(shadow: ShadowRoot) {
  const [full, half, empty] = glyphs(shadow).map(glyphPaint);
  return [full?.[0]?.fill, half?.[1]?.fill, half?.[0]?.stroke, empty?.[0]?.stroke];
}

// The probe is a sibling: an unslotted child of the shadow host is outside the
// flat tree, and Chromium computes no style for it.
function tokenColour(element: HTMLElement, token: string) {
  const probe = document.createElement('span');
  probe.style.color = `var(${token})`;
  element.after(probe);
  try {
    return getComputedStyle(probe).color;
  } finally {
    probe.remove();
  }
}

function expectHalfFill(shadow: ShadowRoot, index: number) {
  const glyph = glyphs(shadow)[index];
  if (!glyph) throw new Error('Expected a rendered glyph');
  const clip = glyphSvgs(glyph).at(-1)?.getRootNode();
  if (!(clip instanceof ShadowRoot) || !clip.host.parentElement) {
    throw new Error('Expected the clipping element for the filled glyph');
  }
  expect(clip.host.parentElement.getBoundingClientRect().width).toBeCloseTo(
    glyph.getBoundingClientRect().width / 2,
  );
}

function formFixture() {
  const form = fixture.querySelector('form');
  if (!form) throw new Error('Expected a rating form');
  return form;
}

it('S1 shows an unrounded score with a half-filled glyph', async () => {
  const { shadow } = await mount(
    '<ki-rating readonly label="Average rating" value="4.3"></ki-rating>',
    'Rated 4.3 out of 5',
    'img',
  );

  await expect.element(page.getByText('4.3', { exact: true })).toBeVisible();
  await expect.poll(() => filledCounts(shadow)).toEqual([1, 1, 1, 1, 1]);
  expectHalfFill(shadow, 4);
});

it('S2 updates fill and visible score and emits only for changed choices', async () => {
  const { rating, shadow } = await mount(
    '<ki-rating label="Usefulness"></ki-rating>',
    'Usefulness',
  );
  const events = changes(rating);

  await radio('3 stars').click();
  await expect.element(page.getByText('3 of 5', { exact: true })).toBeVisible();
  await expect.poll(() => filledCounts(shadow)).toEqual([1, 1, 1, 0, 0]);
  await radio('3 stars').click();

  expect(rating.value).toBe(3);
  expect(events).toEqual([{ value: 3 }]);
});

it('S3 exposes and selects the half step of a star by pointer', async () => {
  const { rating, shadow } = await mount(
    '<ki-rating label="Usefulness" precision="0.5"></ki-rating>',
    'Usefulness',
  );
  const events = changes(rating);

  await radio('2.5 stars').click();

  await expect.element(radio('2.5 stars')).toBeChecked();
  await expect.element(page.getByText('2.5 of 5', { exact: true })).toBeVisible();
  await expect.poll(() => filledCounts(shadow)).toEqual([1, 1, 1, 0, 0]);
  expectHalfFill(shadow, 2);
  expect(events).toEqual([{ value: 2.5 }]);
});

it('S4 enters the group on one tab stop without changing the selection', async () => {
  const { rating, shadow } = await mount(
    '<button tabindex="0">Before</button><ki-rating label="Usefulness" value="3"></ki-rating><button tabindex="0">After</button>',
    'Usefulness',
  );
  const events = changes(rating);
  fixture.querySelector('button')?.focus();

  await userEvent.keyboard('{Tab}');

  await expect.poll(() => shadow.activeElement).toBe(radio('3 stars').element());
  await userEvent.keyboard('{Tab}');
  await expectFocused(page.getByRole('button', { name: 'After' }));
  expect(events).toEqual([]);
});

it('S5 wraps forward and selects once with ArrowRight', async () => {
  const { rating, shadow } = await mount(
    '<ki-rating label="Usefulness" value="5"></ki-rating>',
    'Usefulness',
  );
  const events = changes(rating);
  (radio('5 stars').element() as HTMLElement).focus();

  await userEvent.keyboard('{ArrowRight}');

  await expect.element(radio('1 star')).toBeChecked();
  await expect.poll(() => shadow.activeElement).toBe(radio('1 star').element());
  expect(events).toEqual([{ value: 1 }]);
});

it('S6 selects the first focused option with Space', async () => {
  const { rating, shadow } = await mount(
    '<button tabindex="0">Before</button><ki-rating label="Usefulness"></ki-rating>',
    'Usefulness',
  );
  const events = changes(rating);
  fixture.querySelector('button')?.focus();
  await userEvent.keyboard('{Tab}');
  await expect.poll(() => shadow.activeElement).toBe(radio('1 star').element());

  await userEvent.keyboard(' ');

  await expect.element(radio('1 star')).toBeChecked();
  expect(events).toEqual([{ value: 1 }]);
});

it('S7 reverses horizontal navigation for inherited RTL', async () => {
  const { shadow } = await mount(
    '<div dir="rtl"><ki-rating label="Usefulness" value="3"></ki-rating></div>',
    'Usefulness',
  );
  const [first, second] = glyphs(shadow);
  if (!first || !second) throw new Error('Expected adjacent glyphs');
  expect(first.getBoundingClientRect().left).toBeGreaterThan(second.getBoundingClientRect().left);
  (radio('3 stars').element() as HTMLElement).focus();

  await userEvent.keyboard('{ArrowRight}');

  await expect.element(radio('2 stars')).toBeChecked();
  await expect.poll(() => shadow.activeElement).toBe(radio('2 stars').element());
});

it('S8 exposes one named image with the exact score and no radios', async () => {
  await mount(
    '<ki-rating readonly label="Average rating" value="4.2"></ki-rating>',
    'Rated 4.2 out of 5',
    'img',
  );
  const snapshot = await browserCommands.ariaSnapshot('main');

  expect(snapshot.match(/- img /gu)).toHaveLength(1);
  expect(snapshot).toContain('Rated 4.2 out of 5');
  expect(snapshot).not.toContain('radio');
  await expectAccessible(fixture);
});

it('S9 exposes a named radiogroup and checked radio and passes axe', async () => {
  await mount('<ki-rating label="Usefulness" value="3"></ki-rating>', 'Usefulness');

  await expect.element(radio('3 stars')).toBeChecked();
  expect(
    page.getByRole('radiogroup', { name: 'Usefulness' }).getByRole('radio').all(),
  ).toHaveLength(5);
  await expectAccessible(fixture);
});

it('restores default labels when localization attributes are removed', async () => {
  const { rating } = await mount(
    `<ki-rating label="Usefulness" value="3" option-label="{value} points" score-label="{value} / {max}"></ki-rating>`,
    'Usefulness',
  );
  await expect.element(radio('3 points')).toBeChecked();
  await expect.element(page.getByText('3 / 5', { exact: true })).toBeVisible();

  rating.removeAttribute('option-label');
  rating.removeAttribute('score-label');

  await expect.element(radio('3 stars')).toBeChecked();
  await expect.element(page.getByText('3 of 5', { exact: true })).toBeVisible();
});

// The suite runs the production build unless VITE_KIMEN_DEV_BUILD is 1,
// and only a development build keeps the glyph diagnostics.
const development =
  (import.meta as ImportMeta & { env: { VITE_KIMEN_DEV_BUILD?: string } }).env
    .VITE_KIMEN_DEV_BUILD === '1';

function ratingWarnings(warn: { mock: { calls: unknown[][] } }): unknown[][] {
  return warn.mock.calls.filter(
    ([message]) => typeof message === 'string' && message.startsWith('[Kimen] ki-rating'),
  );
}

it('S18 draws stars for an unimported glyph and names its import once in development', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  try {
    const { rating, shadow } = await mount(
      `<ki-rating label="Energy" value="2" icon-name="zap"
        option-singular-label="{value} bolt" option-label="{value} bolts"></ki-rating>`,
      'Energy',
    );
    await expect.element(radio('2 bolts')).toBeChecked();
    expect([...shadow.querySelectorAll('ki-icon')].map((icon) => icon.name)).toEqual(
      Array(5).fill('star'),
    );

    rating.value = 3;
    await expect.element(radio('3 bolts')).toBeChecked();

    expect(ratingWarnings(warn)).toEqual(
      development
        ? [['[Kimen] ki-rating uses star until you import "@kimen/elements/icons/zap".']]
        : [],
    );
  } finally {
    warn.mockRestore();
  }
});

it('S19 warns in development when heart choices are still named for stars', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  try {
    await mount(
      '<ki-rating label="Usefulness" value="3" icon-name="heart"></ki-rating>',
      'Usefulness',
    );
    await expect.element(radio('3 stars')).toBeChecked();

    expect(ratingWarnings(warn)).toEqual(
      development
        ? [['[Kimen] ki-rating needs option-singular-label and option-label to name "heart".']]
        : [],
    );
  } finally {
    warn.mockRestore();
  }
});

it('S20 presents filled and outlined hearts with matching choice names', async () => {
  const { shadow } = await mount(
    `<ki-rating label="How much did you like it?" value="2" icon-name="heart"
      option-singular-label="{value} heart" option-label="{value} hearts"></ki-rating>`,
    'How much did you like it?',
  );

  await expect.element(radio('1 heart')).toBeVisible();
  await expect.element(radio('2 hearts')).toBeChecked();
  await expect.poll(() => glyphs(shadow).flatMap(glyphSvgs)).toHaveLength(5);
  expect([...shadow.querySelectorAll('ki-icon')].map((icon) => icon.name)).toEqual(
    Array(5).fill('heart'),
  );
  await expect.poll(() => filledCounts(shadow)).toEqual([1, 1, 0, 0, 0]);
});

it('S10 submits one decimal value for each named rating', async () => {
  await mount(
    `<form><ki-rating label="Usefulness" name="usefulness" precision="0.5" value="2.5"></ki-rating>
    <ki-rating label="Clarity" name="clarity" value="4"></ki-rating>
    <ki-rating readonly label="Average rating" name="average" value="4.2"></ki-rating></form>`,
    'Usefulness',
  );
  const form = formFixture();
  let submitted: FormData | undefined;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submitted = new FormData(form);
  });

  form.requestSubmit();

  expect(submitted?.getAll('usefulness')).toEqual(['2.5']);
  expect(submitted?.getAll('clarity')).toEqual(['4']);
  expect(submitted?.has('average')).toBe(false);
});

it('S11 blocks required submission until the rating has a selection', async () => {
  const { rating } = await mount(
    '<form><ki-rating label="Usefulness" name="usefulness" required></ki-rating></form>',
    'Usefulness',
  );
  const form = formFixture();
  const invalid = vi.fn();
  const submitted = vi.fn((event: Event) => {
    event.preventDefault();
  });
  rating.addEventListener('invalid', invalid);
  form.addEventListener('submit', submitted);

  form.requestSubmit();

  expect(invalid).toHaveBeenCalledOnce();
  expect(submitted).not.toHaveBeenCalled();
  await expect
    .element(page.getByRole('radiogroup', { name: 'Usefulness' }))
    .toHaveAttribute('aria-required', 'true');
  await radio('1 star').click();
  form.requestSubmit();
  expect(submitted).toHaveBeenCalledOnce();
});

it('S12 resets the selected radio and submitted value silently', async () => {
  const { rating, shadow } = await mount(
    '<form><ki-rating label="Usefulness" name="usefulness" value="2"></ki-rating></form>',
    'Usefulness',
  );
  const form = formFixture();
  const events = changes(rating);

  // Reset in the same task as the native click so Stencil can coalesce the renders.
  (radio('4 stars').element() as HTMLInputElement).click();
  expect(rating.value).toBe(4);
  form.reset();

  await expect
    .poll(async () => {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      return {
        checked: Array.from(
          shadow.querySelectorAll<HTMLInputElement>('input:checked'),
          ({ value }) => value,
        ),
        submitted: new FormData(form).getAll('usefulness'),
      };
    })
    .toEqual({ checked: ['2'], submitted: ['2'] });
  expect(events).toEqual([{ value: 4 }]);
});

it('S13 disabled fieldsets remove choices from focus and submission', async () => {
  await mount(
    `<form><button tabindex="0" type="button">Before</button><fieldset disabled>
      <ki-rating label="Usefulness" name="usefulness" value="3"></ki-rating>
    </fieldset><button tabindex="0" type="button">After</button></form>`,
    'Usefulness',
  );
  await expect.element(radio('3 stars')).toBeDisabled();
  fixture.querySelector('button')?.focus();

  await userEvent.keyboard('{Tab}');

  await expectFocused(page.getByRole('button', { name: 'After' }));
  expect(new FormData(formFixture()).has('usefulness')).toBe(false);
});

it('S14 paints filled and empty glyphs using their theme overrides', async () => {
  const { rating, shadow } = await mount(
    '<ki-rating label="Usefulness" value="3"></ki-rating>',
    'Usefulness',
  );
  rating.style.setProperty('--ki-rating-on-fg', 'rgb(130, 60, 10)');
  rating.style.setProperty('--ki-rating-off-fg', 'rgb(20, 80, 120)');

  const [first, , , fourth] = glyphs(shadow);
  if (!first || !fourth) throw new Error('Expected filled and empty glyphs');
  await expect.poll(() => glyphPaint(first).at(-1)?.fill).toBe('rgb(130, 60, 10)');
  await expect.poll(() => glyphPaint(fourth)[0]?.stroke).toBe('rgb(20, 80, 120)');
});

it('S21 defaults to neutral and reflects it on the host', async () => {
  const { rating } = await mount(
    '<ki-rating label="Usefulness" value="1"></ki-rating>',
    'Usefulness',
  );

  expect(rating.tone).toBe('neutral');
  await expect.poll(() => rating.getAttribute('tone')).toBe('neutral');
});

it('S22 reflects primary and uses its own fill ink for full and half glyphs', async () => {
  await browserCommands.emulateReducedMotion('reduce');
  try {
    const { rating, shadow } = await mount(
      '<ki-rating label="Usefulness" value="1.5" max="3" precision="0.5"></ki-rating>',
      'Usefulness',
    );
    const neutral = 'rgb(130, 60, 10)';
    const primary = 'rgb(110, 30, 75)';
    const outline = 'rgb(20, 80, 120)';
    rating.style.setProperty('--ki-rating-on-fg', neutral);
    rating.style.setProperty('--ki-rating-primary-on-fg', primary);
    rating.style.setProperty('--ki-rating-off-fg', outline);

    await expect.poll(() => glyphColours(shadow)).toEqual([neutral, neutral, outline, outline]);
    rating.tone = 'primary';

    await expect.poll(() => rating.getAttribute('tone')).toBe('primary');
    await expect.poll(() => glyphColours(shadow)).toEqual([primary, primary, outline, outline]);
    expectHalfFill(shadow, 1);
  } finally {
    await browserCommands.emulateReducedMotion(null);
  }
});

it.each([
  { scheme: 'light', tone: 'neutral' },
  { scheme: 'light', tone: 'primary' },
  { scheme: 'dark', tone: 'neutral' },
  { scheme: 'dark', tone: 'primary' },
] as const)(
  'S23 keeps $tone stars and hearts legible in Onmars $scheme',
  async ({ scheme, tone }) => {
    await browserCommands.emulateReducedMotion('reduce');
    try {
      for (const icon of ['star', 'heart']) {
        const { rating, shadow } = await mount(
          `<div data-ki-theme="onmars" data-ki-color-scheme="${scheme}">
          <ki-rating label="Usefulness" value="1.5" max="3" precision="0.5" tone="${tone}"
            icon-name="${icon}" option-singular-label="{value} ${icon}" option-label="{value} ${icon}s">
          </ki-rating>
        </div>`,
          'Usefulness',
        );
        const filled = tokenColour(
          rating,
          tone === 'neutral' ? '--ki-button-primary-neutral-rest-bg' : '--ki-link-fg',
        );
        const outline = tokenColour(rating, '--ki-rating-off-fg');
        const paints = [filled, filled, outline, outline];
        await expect.poll(() => glyphColours(shadow)).toEqual(paints);
        expectHalfFill(shadow, 1);

        for (const surface of ['--ki-surface-s0', '--ki-surface-s1', '--ki-rating-hover-bg']) {
          const background = tokenColour(rating, surface);
          expect(
            Math.min(...paints.map((paint) => paintContrast(paint, background))),
          ).toBeGreaterThanOrEqual(3);
        }
      }
    } finally {
      await browserCommands.emulateReducedMotion(null);
    }
  },
);

it.each(['light', 'dark'])('S24 preserves the Material 3 palette in %s', async (scheme) => {
  await browserCommands.emulateReducedMotion('reduce');
  try {
    const { rating, shadow } = await mount(
      `<div data-ki-theme="material3" data-ki-color-scheme="${scheme}">
        <ki-rating label="Usefulness" value="1.5" max="3" precision="0.5"></ki-rating>
      </div>`,
      'Usefulness',
    );
    const fill = tokenColour(rating, '--ki-text-warning-high-em');
    const outline = tokenColour(rating, '--ki-rating-off-fg');
    const paints = [fill, fill, outline, outline];
    await expect.poll(() => glyphColours(shadow)).toEqual(paints);

    rating.tone = 'primary';

    await expect.poll(() => rating.getAttribute('tone')).toBe('primary');
    await expect.poll(() => glyphColours(shadow)).toEqual(paints);
  } finally {
    await browserCommands.emulateReducedMotion(null);
  }
});

if (browserCheckApplies('forced-colors')) {
  it('S15 keeps filled and outlined glyphs distinct in forced colours', async (test) => {
    const { shadow } = await mount(
      '<ki-rating label="Usefulness" value="3"></ki-rating>',
      'Usefulness',
    );
    const witness = document.createElement('span');
    witness.style.backgroundColor = 'rgb(1, 2, 3)';
    fixture.append(witness);
    try {
      await browserCommands.emulateForcedColors('active');
      if (
        !navigator.userAgent.includes('Chrome/') &&
        getComputedStyle(witness).backgroundColor === 'rgb(1, 2, 3)'
      ) {
        test.skip('This engine does not apply an emulated forced palette');
        return;
      }
      await expect.poll(() => getComputedStyle(witness).backgroundColor).not.toBe('rgb(1, 2, 3)');
      expect(matchMedia('(forced-colors: active)').matches).toBe(true);
      await expect.poll(() => filledCounts(shadow)).toEqual([1, 1, 1, 0, 0]);
      const [filled, , , empty] = glyphs(shadow);
      if (!filled || !empty) throw new Error('Expected a filled and empty glyph');
      witness.style.backgroundColor = 'Canvas';
      await expect
        .poll(() => {
          const canvas = getComputedStyle(witness).backgroundColor;
          const selected = glyphPaint(filled).at(-1);
          const unselected = glyphPaint(empty)[0];
          return Math.min(
            paintContrast(selected?.fill ?? 'transparent', canvas),
            paintContrast(selected?.stroke ?? 'transparent', canvas),
            paintContrast(unselected?.stroke ?? 'transparent', canvas),
          );
        })
        .toBeGreaterThanOrEqual(3);
      await expect.element(page.getByText('3 of 5', { exact: true })).toBeVisible();
    } finally {
      await browserCommands.emulateForcedColors(null);
    }
  });
}

it('S16 applies the changed score without motion under reduced motion', async () => {
  await browserCommands.emulateReducedMotion('reduce');
  try {
    const { shadow } = await mount(
      '<ki-rating label="Usefulness" value="2"></ki-rating>',
      'Usefulness',
    );
    await expect.poll(() => matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);

    await radio('3 stars').click();

    await expect.element(page.getByText('3 of 5', { exact: true })).toBeVisible();
    expect(shadow.querySelector('[part="scale"]')?.getAnimations({ subtree: true })).toEqual([]);
  } finally {
    await browserCommands.emulateReducedMotion(null);
  }
});

it('S25 holds checked state and form data through rejection and retry', async () => {
  const { rating, shadow } = await mount(
    '<form><ki-rating controlled name="quality" label="Usefulness" value="1" max="3"></ki-rating></form>',
    'Usefulness',
  );
  const form = formFixture();
  const events = changes(rating);
  const proposals: { current: number; proposed: number }[] = [];
  let respond: ((accepted: boolean) => void) | undefined;
  rating.addEventListener('ki-activate', (event) => {
    const { detail } = event as CustomEvent<{ current: number; proposed: number }>;
    proposals.push(detail);
    respond = (accepted) => {
      if (accepted) rating.value = detail.proposed;
    };
    expect(new FormData(form).get('quality')).toBe('1');
    expect(shadow.querySelector('input:checked')?.getAttribute('value')).toBe('1');
  });
  const held = async () => {
    await expect.element(radio('1 star')).toBeChecked();
    await expect.element(radio('2 stars')).not.toBeChecked();
    expect(rating.value).toBe(1);
    expect(new FormData(form).get('quality')).toBe('1');
  };

  (radio('1 star').element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowLeft}');
  expect(shadow.activeElement).toBe(radio('3 stars').element());
  await held();
  await expect.poll(() => proposals.length).toBe(1);
  respond?.(false);
  await held();

  await radio('3 stars').click();
  await held();
  await expect.poll(() => proposals.length).toBe(2);
  respond?.(true);
  await expect.element(radio('3 stars')).toBeChecked();
  expect(new FormData(form).get('quality')).toBe('3');

  expect(proposals).toEqual([
    { current: 1, proposed: 3 },
    { current: 1, proposed: 3 },
  ]);
  expect(events).toEqual([]);
});

it.each(['scripted', 'trusted'])(
  'S25 commits the radio and form value after a %s click',
  async (kind) => {
    const { rating, shadow } = await mount(
      '<form><ki-rating controlled name="quality" label="Usefulness" value="1" max="3"></ki-rating></form>',
      'Usefulness',
    );
    const form = formFixture();
    const events = changes(rating);
    const third = radio('3 stars').element() as HTMLInputElement;
    const snapshot = () => [
      shadow.querySelector<HTMLInputElement>('input:checked')?.value,
      new FormData(form).get('quality'),
    ];
    const accepted = new Promise<ReturnType<typeof snapshot>>((resolve) => {
      rating.addEventListener(
        'ki-activate',
        (event) => {
          rating.value = (event as CustomEvent<{ proposed: number }>).detail.proposed;
          resolve(snapshot());
        },
        { once: true },
      );
    });

    if (kind === 'trusted') await userEvent.click(third);
    else third.click();
    expect(await accepted).toEqual(['3', '3']);
    expect(snapshot()).toEqual(['3', '3']);
    expect(events).toEqual([]);
  },
);

it('S27 resets the committed radio and form value immediately and silently', async () => {
  const { rating, shadow } = await mount(
    '<form><ki-rating controlled name="quality" label="Usefulness" value="1" max="3"></ki-rating></form>',
    'Usefulness',
  );
  const form = formFixture();
  const events = changes(rating);
  const activated = vi.fn();
  rating.addEventListener('ki-activate', activated);
  rating.value = 3;
  await expect.element(radio('3 stars')).toBeChecked();

  form.reset();

  expect(shadow.querySelector<HTMLInputElement>('input:checked')?.value).toBe('1');
  expect(new FormData(form).get('quality')).toBe('1');
  expect(activated).not.toHaveBeenCalled();
  expect(events).toEqual([]);
});

it('S26 reports each pointer, Space and Enter repeat and orders activation before change', async () => {
  const { rating, shadow } = await mount(
    '<ki-rating label="Usefulness"></ki-rating>',
    'Usefulness',
  );
  const log: unknown[] = [];
  rating.addEventListener('ki-activate', (event) => {
    log.push([(event as CustomEvent<unknown>).detail, rating.value]);
  });
  rating.addEventListener('ki-change', (event) => {
    log.push([(event as CustomEvent<unknown>).detail, rating.value]);
  });

  await radio('3 stars').click();
  expect(log).toEqual([
    [{ current: 0, proposed: 3 }, 0],
    [{ value: 3 }, 3],
  ]);
  log.length = 0;
  const repeat = [[{ current: 3, proposed: 3 }, 3]];
  await radio('3 stars').click();
  expect(log.splice(0)).toEqual(repeat);

  const selected = shadow.querySelector<HTMLInputElement>('input:checked');
  if (!selected) throw new Error('Expected the checked radio');
  selected.focus();
  await userEvent.keyboard('[Space]');
  expect(log.splice(0)).toEqual(repeat);
  await userEvent.keyboard('{Enter}');
  expect(log).toEqual(repeat);
  await expect.element(radio('3 stars')).toBeChecked();
});

it('S26 reports a completed pointer press when the checked radio receives no click', async () => {
  const { rating } = await mount(
    '<ki-rating label="Usefulness" value="3"></ki-rating>',
    'Usefulness',
  );
  const activate = vi.fn();
  rating.addEventListener('ki-activate', activate);
  const selected = radio('3 stars').element();
  const pointer = { pointerId: 1, isPrimary: true, button: 0 };

  selected.dispatchEvent(new PointerEvent('pointerup', pointer));
  expect(activate).not.toHaveBeenCalled();
  selected.dispatchEvent(new PointerEvent('pointerdown', pointer));
  selected.dispatchEvent(new PointerEvent('pointerup', pointer));
  expect(activate).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ detail: { current: 3, proposed: 3 } }),
  );
  await expect.element(radio('3 stars')).toBeChecked();
});

it('S26 a Space press cancelled in capture leaves the committed rating selected', async () => {
  const { rating } = await mount(
    '<form><ki-rating controlled name="quality" label="Usefulness" value="3"></ki-rating></form>',
    'Usefulness',
  );
  const selected = radio('3 stars');
  const activate = vi.fn(() => {
    rating.value = 0;
  });
  const cancel = vi.fn((event: KeyboardEvent) => {
    if (event.key === ' ') event.preventDefault();
  });
  rating.addEventListener('ki-activate', activate);
  rating.addEventListener('keydown', cancel, { capture: true });
  (selected.element() as HTMLInputElement).focus();

  await userEvent.keyboard('[Space]');

  expect(cancel).toHaveBeenCalledOnce();
  expect(activate).not.toHaveBeenCalled();
  await expect.element(selected).toBeChecked();
  expect(new FormData(formFixture()).get('quality')).toBe('3');
});

it.each(['pointer', '[Space]', '{Enter}'])(
  'S26 keeps the application’s synchronous clear after a controlled %s repeat',
  async (input) => {
    const { rating } = await mount(
      '<form><ki-rating controlled name="quality" label="Usefulness" value="3"></ki-rating></form>',
      'Usefulness',
    );
    const selected = radio('3 stars');
    const proposals: { current: number; proposed: number }[] = [];
    const events = changes(rating);
    rating.addEventListener('ki-activate', (event) => {
      proposals.push((event as CustomEvent<{ current: number; proposed: number }>).detail);
      rating.value = 0;
    });

    if (input === 'pointer') {
      await selected.click();
    } else {
      (selected.element() as HTMLInputElement).focus();
      await userEvent.keyboard(input);
    }

    expect(proposals).toEqual([{ current: 3, proposed: 3 }]);
    await expect.element(selected).not.toBeChecked();
    expect(rating.value).toBe(0);
    expect(new FormData(formFixture()).has('quality')).toBe(false);
    expect(events).toEqual([]);
  },
);

it.each([
  {
    language: 'es',
    score: 'Nota {value} de {max}',
    singular: '1 estrella',
    plural: '3 estrellas',
    required: 'Elige una nota.',
  },
  {
    language: 'en',
    score: 'Score {value} of {max}',
    singular: '1 star',
    plural: '3 stars',
    required: 'Choose a score.',
  },
])(
  'S28 localizes score, choices and validation in $language',
  async ({ language, score, singular, plural, required }) => {
    const validity = vi.spyOn(ElementInternals.prototype, 'setValidity');
    try {
      const { rating } = await mount(
        `<form lang="${language}"><ki-rating label="Quality" required score-label="${score}" rated-label="${score}"
      option-singular-label="${singular.replace(/^1/, '{value}')}"
      option-label="${plural.replace(/^3/, '{value}')}" required-message="${required}"></ki-rating></form>`,
        'Quality',
      );
      const formatted = (value: number) =>
        score.replaceAll('{value}', String(value)).replaceAll('{max}', '5');
      for (const value of [0, 1, 3]) {
        rating.readonly = false;
        rating.value = value;
        await expect.element(page.getByText(formatted(value), { exact: true })).toBeVisible();
        await expect.element(radio(singular)).toBeVisible();
        await expect.element(radio(plural)).toBeVisible();
        expect(formFixture().checkValidity()).toBe(value > 0);
        if (value === 0) {
          expect(validity).toHaveBeenCalledWith(
            { valueMissing: true },
            required,
            expect.any(HTMLInputElement),
          );
        }
        rating.readonly = true;
        await expect.element(page.getByRole('img', { name: formatted(value) })).toBeVisible();
      }
    } finally {
      validity.mockRestore();
    }
  },
);

it('S2 S8 S9 S11: the React guide localizes, validates and submits an editable rating', async () => {
  // Rating has no host validationMessage getter. Read the platform's message
  // from the real internals attached to this rating.
  const attachments = vi.spyOn(HTMLElement.prototype, 'attachInternals');
  onTestFinished(() => {
    attachments.mockRestore();
  });
  const { rating, shadow } = await mount(
    reactGuideExample('score-label="Nota {value} de {max}"'),
    'Valoración',
  );
  const attachment = attachments.mock.results[attachments.mock.contexts.indexOf(rating)];
  if (attachment?.type !== 'return') throw new Error('Missing rating form internals');
  const internals = attachment.value;
  const changesSeen = changes(rating);
  const form = formFixture();
  const invalid = vi.fn();
  rating.addEventListener('invalid', invalid);
  const submissions = recordGuideSubmissions(form);
  const save = page.getByRole('button', { name: 'Guardar' });
  const group = page.getByRole('radiogroup', { name: 'Valoración' });

  await expect.element(page.getByText('Nota 0 de 5', { exact: true })).toBeVisible();
  expect(page.getByRole('img').all()).toHaveLength(1);
  await expect.element(page.getByRole('img', { name: 'Nota 4 de 5' })).toBeVisible();
  await expect.element(group).toHaveAttribute('aria-required', 'true');
  await save.click();
  expect(invalid).toHaveBeenCalledOnce();
  expect(internals.validity.valueMissing).toBe(true);
  expect(internals.validationMessage).toBe('Selecciona una valoración.');
  expect(submissions).toEqual([]);

  const choice = group.getByRole('radio', { name: '3 estrellas' });
  await choice.click();
  await expect.element(choice).toBeChecked();
  await expect.element(page.getByText('Nota 3 de 5', { exact: true })).toBeVisible();
  await expect.poll(() => filledCounts(shadow)).toEqual([1, 1, 1, 0, 0]);
  expect(changesSeen).toEqual([{ value: 3 }]);
  await save.click();
  expect(submissions.map((data) => Array.from(data))).toEqual([[['rating', '3']]]);
});
