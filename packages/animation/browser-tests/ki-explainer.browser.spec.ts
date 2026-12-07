// @spec:274-animation-explainer
// @spec:272-scenes-code-ai
import { afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser harness.
import { expectAccessible } from '../../elements/browser-tests/axe.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser harness.
import { alphaOf, svgTextMeasurement } from '../../elements/browser-tests/contracts.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';
import { defineCustomElement, type KiExplainer } from '../dist/components/ki-explainer.js';
import { defineCustomElement as defineProcess } from '../dist/components/ki-scene-process.js';
import { example as callStack } from '../src/components/ki-scene-call-stack/gallery.js';
import { narrowTitle, narrowSceneLabel } from '../src/components/ki-explainer/gallery.js';
import { caption, changed, marker, playbackPaint, settleFrame } from './fixture.js';
import { playThrough, playbackTestTimeout } from './playback.js';

const process = {
  type: 'process',
  data: { items: [{ label: 'Code' }, { label: 'Build' }] },
  say: ['Write the code', 'Build the output', 'The output is ready'],
};
const release = {
  ...process,
  data: { items: [{ label: 'Review' }, { label: 'Release' }] },
  say: ['Review the changes', 'Release the build', 'The build is live'],
};
const piece = {
  title: 'From code to release',
  locale: 'en',
  frame: { aspect: '16:9', fps: 30 },
  scenes: [process, { ...release, transition: 'fade' }],
};
const stages = (host: HTMLElement) => [
  ...(host.shadowRoot?.querySelectorAll<SVGSVGElement>('svg[role="img"]') ?? []),
];

function create(spec: unknown = piece): InstanceType<typeof KiExplainer> {
  const host = document.createElement('ki-explainer') as InstanceType<typeof KiExplainer>;
  host.autoplay = false;
  host.loop = false;
  host.style.setProperty('--ki-scene-tempo', '0.25');
  host.style.setProperty('--ki-scene-hold', '0.1');
  host.style.setProperty('--ki-scene-transition', '400ms');
  const script = document.createElement('script');
  script.type = 'application/json';
  script.textContent = JSON.stringify(spec);
  host.append(script);
  return host;
}

async function mount(
  host = create(),
  parent = document.body,
): Promise<InstanceType<typeof KiExplainer>> {
  parent.append(host);
  await changed(() => stages(host).length > 0);
  return host;
}

beforeAll(() => {
  defineCustomElement();
  defineProcess();
});
afterEach(() => {
  document.body.replaceChildren();
});

it(
  'S1 announces scenes and emits scene-local steps in order before ki-end',
  async () => {
    const host = create({ ...piece, scenes: [process, release] });
    const sequence: unknown[] = [];
    host.addEventListener('ki-scene-change', (event) =>
      sequence.push((event as CustomEvent<unknown>).detail),
    );
    host.addEventListener('ki-step', (event) =>
      sequence.push((event as CustomEvent<unknown>).detail),
    );
    host.addEventListener('ki-end', () => sequence.push('end'));
    await mount(host);
    await playThrough(host, () => host.play());
    expect(sequence).toEqual([
      { index: 0, type: 'process' },
      ...process.say.map((say, index) => ({ index, say })),
      { index: 1, type: 'process' },
      ...release.say.map((say, index) => ({ index, say })),
      'end',
    ]);
    expect(caption(host)).toBe(release.say[2]);
  },
  playbackTestTimeout,
);

it.each([
  ['seek', (host: InstanceType<typeof KiExplainer>) => host.seek(0), [process.say[0]]],
  [
    'step selection',
    (host: InstanceType<typeof KiExplainer>) => host.goToStep(1),
    [process.say[1]],
  ],
  [
    'disconnect',
    (host: InstanceType<typeof KiExplainer>) => {
      host.remove();
    },
    [],
  ],
] as const)(
  'S1 suppresses superseded narration after a scene listener triggers %s',
  async (_name, interrupt, expected) => {
    const host = await mount();
    const cues: string[] = [];
    let interrupted = false;
    host.addEventListener('ki-step', (event) => {
      cues.push((event as CustomEvent<{ say: string }>).detail.say);
    });
    host.addEventListener('ki-scene-change', (event) => {
      if ((event as CustomEvent<{ index: number }>).detail.index !== 1) return;
      interrupted = true;
      void interrupt(host);
    });
    await host.seek(6.3);
    expect(interrupted).toBe(true);
    expect(cues).toEqual(expected);
  },
);

it('S2 paints a cross-fade from the piece time and restores an earlier scene on seek', async () => {
  const host = await mount();
  host.motion = 'full';
  await host.seek(6.3);
  const [outgoing, incoming] = stages(host);
  if (!outgoing || !incoming) throw new Error('Missing fade layers');
  expect(getComputedStyle(outgoing).opacity).toBe('1');
  expect(Number(getComputedStyle(incoming).opacity)).toBeCloseTo(0.5);
  expect(outgoing.getAttribute('aria-hidden')).toBe('true');
  expect(incoming.getAnimations({ subtree: true })).toEqual([]);
  expect([scenePaintRecords(outgoing)]).toEqual(await playbackPaint(process, [6]));
  const fade = incoming.style.opacity;
  incoming.style.opacity = '1';
  const openingPaint = scenePaintRecords(incoming);
  incoming.style.opacity = fade;
  expect([openingPaint]).toEqual(await playbackPaint(release, [0]));
  expect(caption(host)).toBe(release.say[0]);
  await host.seek(0);
  expect(stages(host)).toHaveLength(1);
  expect(caption(host)).toBe(process.say[0]);
});

it('S3 S4 advances with Space, keeps focus and announces the numbered scene', async () => {
  const tokens = document.createElement('style');
  tokens.textContent = base;
  document.body.append(tokens);
  const main = document.createElement('main');
  document.body.append(main);
  const host = create();
  host.motion = 'full';
  host.sceneLabel = 'Chapter {scene} of {total}';
  await mount(host, main);
  await host.seek(4.3);
  const next = page.getByRole('button', { name: 'Next step', exact: true }).element();
  const timeline = page
    .getByRole('slider', { name: 'Timeline', exact: true })
    .element() as HTMLInputElement;
  timeline.focus();
  await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
  expect(host.shadowRoot?.activeElement).toBe(next);
  await userEvent.keyboard(' ');
  await changed(() => caption(host) === release.say[0]);
  await expect.element(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await settleFrame(host);
  expect(host.shadowRoot?.activeElement).toBe(next);
  expect(getComputedStyle(next).outlineStyle).toBe('solid');
  await expect.element(page.getByRole('region', { name: piece.title })).toBeVisible();
  await expect.element(page.getByRole('img', { name: 'Process' })).toBeVisible();
  expect(
    host.shadowRoot?.querySelector('[part="scene-position"][aria-live="polite"]')?.textContent,
  ).toBe('Chapter 2 of 2');
  expect(host.shadowRoot?.querySelector('[part="caption"][aria-live="polite"]')?.textContent).toBe(
    release.say[0],
  );
  expect(timeline.valueAsNumber).toBeCloseTo(8.699, 3);
  expect(stages(host).map((svg) => scenePaintRecords(svg))).toEqual(
    await playbackPaint(release, [2.199]),
  );
  const [stage] = stages(host);
  if (!stage) throw new Error('Missing settled Process stage');
  const texts = [...stage.querySelectorAll('text')];
  expect(texts.map(({ textContent }) => textContent)).toEqual(['Review', '1', 'Release', '2']);
  const stagePaint = getComputedStyle(stage);
  const surface = stagePaint.backgroundColor;
  expect(alphaOf(surface)).toBe(1);
  expect(stagePaint.opacity).toBe('1');
  expect(stagePaint.backgroundImage).toBe('none');
  for (const text of texts) {
    const box = text.parentElement?.querySelector(':scope > rect');
    const ink = getComputedStyle(text);
    const panel = box ? getComputedStyle(box) : undefined;
    const ground = panel?.fill ?? surface;
    // The Process card places labels inside their nodes and numerals on the
    // stage. The Explainer card keeps that paint and spec 264 requires 4.5:1
    // on held text. Measure the foreground SVG fill against its own backing.
    for (let layer: Element | null = text; layer && layer !== stage; layer = layer.parentElement) {
      expect(getComputedStyle(layer).opacity).toBe('1');
    }
    expect(ink.fillOpacity).toBe('1');
    if (panel) {
      expect(panel.opacity).toBe('1');
      expect(panel.fillOpacity).toBe('1');
    }
    expect(alphaOf(ground)).toBe(1);
    const { ratio } = svgTextMeasurement(text);
    expect(ratio, text.textContent).toBeGreaterThanOrEqual(4.5);
  }
  // Axe reports short numerals or an unresolved SVG backing. The audit
  // accepts those findings only for the corresponding measured text nodes.
  await expectAccessible(main);
});

it('S6 inherits scene surface paint and respects the scene part API', async () => {
  const host = create();
  host.style.setProperty('--ki-scene-surface', 'rgb(25, 30, 35)');
  await mount(host);
  await host.seek(8);
  expect(caption(host)).toBe(release.say[0]);
  const [stage] = stages(host);
  if (!stage) throw new Error('Missing stage');
  expect(getComputedStyle(stage).backgroundColor).toBe('rgb(25, 30, 35)');
  expect(stage.querySelector('[part="b0"]')?.textContent).toContain('Review');
  const radius = stage.querySelector('[part="b0"] rect')?.getAttribute('rx');
  host.style.setProperty('--ki-scene-radius', '18px');
  await changed(() => {
    const current = stages(host)[0]?.querySelector('[part="b0"] rect');
    return current !== null && current !== undefined && current.getAttribute('rx') !== radius;
  });
  expect(stages(host)[0]).toBe(stage);
  expect(caption(host)).toBe(release.say[0]);
  const timeline = page
    .getByRole('slider', { name: 'Timeline', exact: true })
    .element() as HTMLInputElement;
  expect(timeline.valueAsNumber).toBe(8);
});

it('S7 clears a valid playback view when one scene of its replacement is invalid', async () => {
  const host = await mount();
  host.spec = JSON.stringify({
    ...piece,
    scenes: [process, { ...release, say: ['Only one line'] }],
  });
  const alert = page.getByRole('alert');
  await expect.element(alert).toBeVisible();
  await expect
    .element(alert.getByText('scenes[1].say needs 3 lines, one per step (got 1)', { exact: true }))
    .toBeVisible();
  expect(stages(host)).toHaveLength(0);
  expect(host.shadowRoot?.querySelector('[part="controls"]')).toBeNull();
});

it('S7 clears every storyboard frame and exposes all errors for an unknown scene', async () => {
  const host = create();
  host.motion = 'storyboard';
  await mount(host);
  host.spec = JSON.stringify({
    ...piece,
    scenes: [process, { type: 'unknown', data: 7, say: [null], color: 'blue' }],
  });
  const alert = page.getByRole('alert');
  await expect.element(alert).toBeVisible();
  for (const error of [
    'scenes[1].type must name a supported scene type',
    'scenes[1].color is not a scene field',
    'scenes[1].data must be an object',
    'scenes[1].say[0] must be a sentence',
  ]) {
    await expect.element(alert.getByText(error, { exact: true })).toBeVisible();
  }
  expect(host.shadowRoot?.querySelector('figure, svg, button, input')).toBeNull();
});

it('S8 shows the incoming step end alone when auto follows reduced motion', async () => {
  const host = await mount();
  await host.seek(6.3);
  expect(stages(host)).toHaveLength(2);
  try {
    await commands.emulateReducedMotion('reduce');
    // The preference change reaches a connected player on a rendering update.
    await expect.poll(() => stages(host).length).toBe(1);
    await host.seek(0);
    await host.seek(6.3);
    expect(stages(host)).toHaveLength(1);
    expect(marker(host)).toBe(244);
    expect(caption(host)).toBe(release.say[0]);
  } finally {
    await commands.emulateReducedMotion(null);
  }
});

it('S5 groups explainer storyboard frames in scene order with localized image labels', async () => {
  const host = create();
  host.motion = 'storyboard';
  host.stepLabel = 'Panel {step}';
  await mount(host);
  expect(stages(host).map((svg) => svg.getAttribute('aria-label'))).toEqual([
    'Panel 1',
    'Panel 2',
    'Panel 3',
    'Panel 1',
    'Panel 2',
    'Panel 3',
  ]);
  expect(
    [...(host.shadowRoot?.querySelectorAll('figcaption') ?? [])].map((node) => node.textContent),
  ).toEqual([...process.say, ...release.say]);
  expect(host.shadowRoot?.querySelector('button, input')).toBeNull();
  const times = [2.199, 4.199, 6];
  expect(stages(host).map((svg) => scenePaintRecords(svg))).toEqual([
    ...(await playbackPaint(process, times)),
    ...(await playbackPaint(release, times)),
  ]);
  const before = stages(host).map((svg) => svg.innerHTML);
  await host.play();
  await host.seek(8);
  expect(stages(host).map((svg) => svg.innerHTML)).toEqual(before);
});

it.each([1, 2])(
  'S9 emits a scene entry before the first cue when %i scenes loop',
  async (count) => {
    const host = create({ ...piece, scenes: [process, release].slice(0, count) });
    host.loop = true;
    await mount(host);
    await host.seek(6.1 * count - 0.2);
    const events: unknown[] = [];
    host.addEventListener('ki-end', () => events.push('end'));
    host.addEventListener('ki-scene-change', (event) => {
      events.push((event as CustomEvent<unknown>).detail);
    });
    host.addEventListener('ki-step', (event) => {
      events.push((event as CustomEvent<unknown>).detail);
      if (events.includes('end')) void host.pause();
    });
    await host.play();
    await changed(() => events.at(-1) !== 'end' && events.length >= 2);
    expect(events).toEqual([
      'end',
      { index: 0, type: 'process' },
      { index: 0, say: process.say[0] },
    ]);
  },
);

it('S12 paints the selected zero-hold closing step identically when seeking to its stop time', async () => {
  const style = document.createElement('style');
  style.textContent = base;
  document.body.append(style);
  const host = create({ ...piece, scenes: [process, release] });
  host.motion = 'full';
  host.style.setProperty('--ki-scene-hold', '0');
  await mount(host);
  await host.goToStep(2);
  await expect.element(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  const time = (
    page.getByRole('slider', { name: 'Timeline', exact: true }).element() as HTMLInputElement
  ).valueAsNumber;
  expect(time).toBeCloseTo(5.999, 3);
  expect(caption(host)).toBe(process.say[2]);
  const closingPaint = stages(host).map((svg) => scenePaintRecords(svg));
  expect(closingPaint).toEqual(await playbackPaint(process, [time]));
  await host.seek(time);
  expect(caption(host)).toBe(process.say[2]);
  expect(stages(host).map((svg) => scenePaintRecords(svg))).toEqual(closingPaint);
  await host.seek(6);
  expect(caption(host)).toBe(release.say[0]);
  expect(stages(host).map((svg) => scenePaintRecords(svg))).toEqual(
    await playbackPaint(release, [0]),
  );
});

it('S4 wraps long unbroken title and status text in a narrow RTL explainer', async () => {
  const column = document.createElement('div');
  column.dir = 'rtl';
  column.style.inlineSize = '240px';
  document.body.append(column);
  const host = create({ ...piece, title: narrowTitle });
  host.controls = false;
  host.sceneLabel = narrowSceneLabel;
  await mount(host, column);
  const header = host.shadowRoot?.querySelector('header');
  const bounds = column.getBoundingClientRect();
  expect(header?.children).toHaveLength(2);
  for (const child of header?.children ?? []) {
    const text = document.createRange();
    text.selectNodeContents(child);
    const lines = [...text.getClientRects()];
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) {
      expect(line.left).toBeGreaterThanOrEqual(bounds.left - 1);
      expect(line.right).toBeLessThanOrEqual(bounds.right + 1);
    }
  }
});

it('S4 lets an explicit locale override the piece locale even when it matches the inherited language', async () => {
  const host = create({ ...piece, locale: 'ar-EG' });
  host.lang = 'en';
  await mount(host);
  const position = () => host.shadowRoot?.querySelector('[part="scene-position"]')?.textContent;
  const arabic = new Intl.NumberFormat('ar-EG');
  expect(position()).toBe(`Scene ${arabic.format(1)} of ${arabic.format(2)}`);
  host.locale = 'en';
  await changed(() => position() === 'Scene 1 of 2');
});

it('S13 shows the first scene’s held frame before starting playback', async () => {
  const host = create();
  host.motion = 'full';
  await mount(host);
  await settleFrame(host);
  const opacity = () => stages(host)[0]?.querySelector<SVGElement>('[part="tk"]')?.style.opacity;
  const timeline = host.shadowRoot?.querySelector<HTMLInputElement>('input[type="range"]');
  expect(opacity()).toBe('1');
  expect(caption(host)).toBe(process.say[0]);
  expect(timeline?.valueAsNumber).toBe(0);
  await host.play();
  expect(opacity()).toBe('0');
  await host.pause();
});

it('S38 uses the scene return heading in a Spanish explainer', async () => {
  const host = create({
    ...piece,
    title: 'Pila de llamadas',
    locale: 'es',
    scenes: [{ ...callStack, data: { ...callStack.data, returnsLabel: 'Retornos' } }],
  });
  host.motion = 'reduced';
  await mount(host);
  await host.seek(6.5);
  expect(stages(host)[0]?.querySelector('[part="returns-heading"] text')?.textContent).toBe(
    'Retornos',
  );
});

it('uses the inherited glyph transform during a playback control press', async () => {
  const scope = document.createElement('section');
  const sheet = document.createElement('style');
  sheet.textContent = base;
  scope.append(sheet);
  scope.style.setProperty('--ki-motion-transform-control-icon-press', 'scale(0.75)');
  document.body.append(scope);
  const host = await mount(create(), scope);
  const control = host.shadowRoot?.querySelector('.controls > button:enabled');
  const glyph = control?.querySelector('svg');
  if (!control || !glyph) throw new Error('Expected an enabled playback control with a glyph');
  control.setAttribute('data-ki-pressed', '');
  if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    expect(getComputedStyle(glyph).transform).toBe('matrix(0.75, 0, 0, 0.75, 0, 0)');
  } else {
    expect(getComputedStyle(glyph).transform).toBe('none');
  }
});
