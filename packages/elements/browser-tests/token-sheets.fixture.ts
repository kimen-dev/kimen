import coreCss from '@kimen/tokens/css/core?raw';
import fullCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect } from 'vitest';
import { commands } from 'vitest/browser';

import { componentEntries, defineAllComponents } from './all-components';
import { fixtureFor } from './visual/galleries';

// The core token sheet plus a tag's own sheet paint that tag exactly as the
// full token sheet does, and every override, theme and preference mode keeps
// working on a split page without `!important`.
//
// "Looks as it does" is measured, never read by token name: every standard
// computed property of every element a component paints (its host, its shadow
// tree and the components it renders, transitively) is compared between a
// page that loads the full sheet and a page that loads the split sheets. A
// custom property is never compared: a split page declares fewer of them by
// design, and that is exactly what S1 asserts on its own.
export const browserCommands = commands as unknown as {
  emulateContrast: (contrast: 'more' | 'no-preference' | null) => Promise<boolean>;
  emulateReducedMotion: (value: 'no-preference' | 'reduce' | null) => Promise<void>;
  resetPointer: () => Promise<void>;
};

// Read the built tag sheets as strings to compare their rendered output.
// scripts/tests/token-css-exports.test.mjs verifies their public import paths.
const tagSheets: Record<string, string> = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('../../tokens/dist/css/ki-*.css', {
      query: '?raw',
      import: 'default',
      eager: true,
    }),
  ).map(([path, css]) => [/(ki-[a-z0-9-]+)\.css$/u.exec(path)?.[1] ?? path, css]),
);

const SHEET_CLASS = 'token-sheets-under-test';
const SHADOW_RENDER_DEADLINE_MS = 1500;

async function nextFrame(): Promise<void> {
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

export function sheetFor(tag: string): string {
  const css = tagSheets[tag];
  if (css === undefined) throw new Error(`@kimen/tokens publishes no sheet for ${tag}`);
  return css;
}

/** Load exactly these stylesheets, in this order, and nothing else from Kimen. */
export function loadSheets(...sheets: string[]): void {
  for (const style of document.querySelectorAll(`style.${SHEET_CLASS}`)) style.remove();
  for (const css of sheets) appendSheet(css);
}

export function appendSheet(css: string): void {
  const style = document.createElement('style');
  style.className = SHEET_CLASS;
  style.textContent = css;
  document.head.append(style);
}

function hostsIn(root: ParentNode): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>('*')].filter((element) =>
    element.localName.startsWith('ki-'),
  );
}

/** Every element a region paints: light DOM, and every shadow tree reachable from it. */
function paintedElements(root: Element): Element[] {
  const found: Element[] = [root];
  const walk = (scope: ParentNode): void => {
    for (const element of scope.querySelectorAll('*')) {
      found.push(element);
      if (element.shadowRoot !== null) walk(element.shadowRoot);
    }
  };
  walk(root);
  if (root.shadowRoot !== null) walk(root.shadowRoot);
  return found;
}

/** The tags a region uses in its own light DOM: the tags a page imports. */
function lightDomTags(root: Element): string[] {
  return [
    ...new Set([root, ...root.querySelectorAll('*')].map((element) => element.localName)),
  ].filter((tag) => tag.startsWith('ki-'));
}

function svgReference(
  element: Element,
  value: string,
  elements: Element[],
  kind: 'marker' | 'clipPath',
): string {
  const id = /^url\(["']?#([^"')]+)["']?\)$/u.exec(value)?.[1];
  if (!id) return value;
  const tree = element.getRootNode();
  if (!(tree instanceof ShadowRoot || tree instanceof Document)) return value;
  const target = tree.getElementById(id);
  const index = target?.localName === kind ? elements.indexOf(target) : -1;
  // Match the resolved definition in paint order. Scene IDs vary by instance.
  return index < 0 ? value : `${kind} at ${String(index)}`;
}

async function waitForShadowRender(root: ParentNode): Promise<void> {
  const hosts = hostsIn(root);
  await Promise.all(
    [...new Set(hosts.map((host) => host.localName))].map((tag) => customElements.whenDefined(tag)),
  );
  const pending = (): boolean =>
    hosts.some(
      (host) =>
        host.shadowRoot !== null &&
        !host.shadowRoot.hasChildNodes() &&
        getComputedStyle(host).display !== 'none',
    );
  const deadline = Date.now() + SHADOW_RENDER_DEADLINE_MS;
  while (pending() && Date.now() < deadline) await nextFrame();
  await nextFrame();
  await nextFrame();
}

/**
 * Every standard computed property of every painted element, one line each.
 * Custom properties are left out: what a page declares is S1's business,
 * what it paints is everybody's.
 */
export async function paint(root: Element): Promise<string[]> {
  const elements = paintedElements(root);
  // Some loops still run under reduced motion (for example the slow spinner).
  // Compare the same animation phase under each sheet.
  const loops = elements
    .flatMap((element) => element.getAnimations())
    .filter((animation) => animation.effect?.getTiming().iterations === Infinity)
    .map((animation) => ({
      animation,
      time: animation.currentTime,
      running: animation.playState === 'running',
    }));
  try {
    for (const { animation } of loops) animation.pause();
    await Promise.all(loops.map(({ animation }) => animation.ready));
    for (const { animation } of loops) animation.currentTime = 0;
    return elements.flatMap((element, index) => {
      const style = getComputedStyle(element);
      const label = `${String(index)} ${element.localName}${element.getAttribute('part') === null ? '' : `::part(${element.getAttribute('part') ?? ''})`}`;
      const lines: string[] = [];
      const propertyCount = style.length;
      for (let property = 0; property < propertyCount; property += 1) {
        const name = style.item(property);
        if (name.startsWith('--')) continue;
        const value = style.getPropertyValue(name);
        const referenceKind = name.startsWith('marker-')
          ? 'marker'
          : name === 'clip-path'
            ? 'clipPath'
            : undefined;
        const painted = referenceKind
          ? svgReference(element, value, elements, referenceKind)
          : value;
        lines.push(`${label} ${name}: ${painted}`);
      }
      return lines;
    });
  } finally {
    for (const { animation, time, running } of loops) {
      animation.currentTime = time;
      if (running) animation.play();
    }
  }
}

/** Mount `html` in a fresh region under whatever sheets are loaded. */
export async function mount(
  html: string,
  {
    theme,
    scheme,
    prepare,
  }: {
    theme?: string;
    scheme?: string;
    prepare?: ((wrapper: HTMLElement) => Promise<void>) | undefined;
  } = {},
): Promise<HTMLElement> {
  document.body.replaceChildren();
  const wrapper = document.createElement('div');
  // Clear of the pointer, which rests at the page origin.
  wrapper.style.padding = '48px';
  if (theme !== undefined) wrapper.setAttribute('data-ki-theme', theme);
  if (scheme !== undefined) wrapper.setAttribute('data-ki-color-scheme', scheme);
  wrapper.innerHTML = html;
  document.body.append(wrapper);
  await waitForShadowRender(wrapper);
  await prepare?.(wrapper);
  await nextFrame();
  return wrapper;
}

/** What `html` paints under the full sheet, then under the given split sheets. */
export async function compare(
  html: string,
  split: string[],
  options: {
    theme?: string;
    scheme?: string;
    extra?: string[];
    prepare?: ((wrapper: HTMLElement) => Promise<void>) | undefined;
  } = {},
): Promise<{ full: string[]; split: string[] }> {
  const extra = options.extra ?? [];
  loadSheets(fullCss, ...extra);
  const withFull = await paint(await mount(html, options));
  loadSheets(...split, ...extra);
  const withSplit = await paint(await mount(html, options));
  return { full: withFull, split: withSplit };
}

export function firstDifferences(left: string[], right: string[], limit = 12): string[] {
  const differences: string[] = [];
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length && differences.length < limit; index += 1) {
    if (left[index] !== right[index]) {
      differences.push(
        `full:  ${left[index] ?? '(nothing)'}\nsplit: ${right[index] ?? '(nothing)'}`,
      );
    }
  }
  return differences;
}

export function useTokenSheetFixture(): void {
  beforeAll(async () => {
    defineAllComponents();
    await browserCommands.emulateReducedMotion('reduce');
    await browserCommands.resetPointer();
  });

  afterEach(() => {
    document.body.replaceChildren();
    document.documentElement.removeAttribute('style');
  });

  afterAll(async () => {
    for (const style of document.querySelectorAll(`style.${SHEET_CLASS}`)) style.remove();
    await browserCommands.emulateReducedMotion(null);
  });
}

// S2 reads every computed property of every painted element twice. Since
// PR #715, ki-workflow mounts only its active view and paints 644 elements
// per mount (ki-workflow-node paints 129). After PR #715, release CI took
// 25.4 s in Firefox and 35.0 s in WebKit (run 46621758293). WebKit on main
// hit the 60 s deadline (62.8 s reported, run 46630186991).
// Before PR #715, it took 51.9 s in Firefox and 54.0 s in WebKit (46581440140).
// Linux Firefox also took 37.6 s for ki-data-table and 28.2 s for ki-app-shell.
// Allow for roughly 2× runner variance and reserve the deadline for hangs.
export const TOKEN_SHEET_SWEEP_TIMEOUT_MS = 120_000;

// Keep the ranges disjoint as the registration inventory grows. Vitest shards files.
export function tokenSheetEntries(part: 1 | 2 | 3 | 4): typeof componentEntries {
  const size = Math.ceil(componentEntries.length / 4);
  return componentEntries.slice((part - 1) * size, part * size);
}

const sheetsByTag = new Map(componentEntries.map(({ tag, tokenSheet }) => [tag, tokenSheet]));

export async function expectTokenSheetPaint({
  tag,
  tokenSheet,
}: (typeof componentEntries)[number]): Promise<void> {
  const { html, prepare } = fixtureFor(tag).gallery;
  loadSheets(fullCss);
  const withFull = await mount(html, { prepare });
  const full = await paint(withFull);
  // The page imports one sheet for every tag its own markup uses.
  const used = new Set([
    tokenSheet,
    ...lightDomTags(withFull).map((child) => sheetsByTag.get(child as `ki-${string}`) ?? child),
  ]);
  loadSheets(coreCss, ...[...used].map(sheetFor));
  const split = await paint(await mount(html, { prepare }));

  expect(split.length, `${tag} painted a different set of elements`).toBe(full.length);
  expect(firstDifferences(full, split)).toEqual([]);
}
