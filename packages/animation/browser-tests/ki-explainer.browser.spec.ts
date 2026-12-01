// @spec:274-animation-explainer
import { afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser harness.
import { expectAccessible } from '../../elements/browser-tests/axe.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';
import { defineCustomElement, type KiExplainer } from '../dist/components/ki-explainer.js';
import { caption, changed, marker } from './fixture.js';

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
  ...(host.shadowRoot?.querySelectorAll('svg[role="img"]') ?? []),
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

async function mount(host = create()): Promise<InstanceType<typeof KiExplainer>> {
  document.body.append(host);
  await changed(() => stages(host).length > 0);
  return host;
}

beforeAll(defineCustomElement);
afterEach(() => {
  document.body.replaceChildren();
});

it('S1 announces scenes and emits scene-local steps in order before ki-end', async () => {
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
  await host.play();
  await changed(() => sequence.includes('end'), 6000);
  expect(sequence).toEqual([
    { index: 0, type: 'process' },
    ...process.say.map((say, index) => ({ index, say })),
    { index: 1, type: 'process' },
    ...release.say.map((say, index) => ({ index, say })),
    'end',
  ]);
  expect(caption(host)).toBe(release.say[2]);
});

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
  expect(caption(host)).toBe(release.say[0]);
  await host.seek(0);
  expect(stages(host)).toHaveLength(1);
  expect(caption(host)).toBe(process.say[0]);
});

it('S3 S4 advances with Space, keeps focus and announces the numbered scene', async () => {
  const tokens = document.createElement('style');
  tokens.textContent = base;
  document.body.append(tokens);
  const host = create();
  host.sceneLabel = 'Chapter {scene} of {total}';
  await mount(host);
  await host.seek(4.3);
  const next = [...(host.shadowRoot?.querySelectorAll('button') ?? [])].find(
    (button) => button.textContent === 'Next step',
  );
  const timeline = host.shadowRoot?.querySelector('input');
  if (!next || !timeline) throw new Error('Missing playback controls');
  timeline.focus();
  await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
  expect(host.shadowRoot?.activeElement).toBe(next);
  await userEvent.keyboard(' ');
  await changed(() => caption(host) === release.say[0]);
  await changed(() => host.shadowRoot?.querySelector('button')?.textContent === 'Play');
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
  await expectAccessible(host);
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
});

it('S7 clears a valid playback view when one scene of its replacement is invalid', async () => {
  const host = await mount();
  host.spec = JSON.stringify({
    ...piece,
    scenes: [process, { ...release, say: ['Only one line'] }],
  });
  await expect.element(page.getByRole('alert')).toHaveTextContent('scenes[1].say needs 3 lines');
  expect(stages(host)).toHaveLength(0);
  expect(host.shadowRoot?.querySelector('[part="controls"]')).toBeNull();
});

it('S8 shows the incoming step end alone when auto follows reduced motion', async () => {
  const host = await mount();
  await commands.emulateReducedMotion('reduce');
  try {
    await changed(() => marker(host) === 244);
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
  const before = stages(host).map((svg) => svg.innerHTML);
  await host.play();
  await host.seek(8);
  expect(stages(host).map((svg) => svg.innerHTML)).toEqual(before);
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
