import { afterEach, beforeAll, expect, it } from 'vitest';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only contrast meter.
import { paintContrast } from '../../elements/browser-tests/contracts.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only token assets.
import base from '../../tokens/dist/css/tokens.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only token assets.
import core from '../../tokens/dist/css/core.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only token assets.
import material3 from '../../tokens/dist/css/tokens.material3.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only token assets.
import sceneCss from '../../tokens/dist/css/ki-scene.css?raw';
import { defineCustomElements } from '../loader/index.js';
import { mountThings, sceneStage, type ThingsInput, type ThingsTag } from './things-fixture.js';

interface Profile {
  times: number[];
}
const cases = import.meta.glob<ThingsInput>(
  './fixtures/references/{anatomy,stack,cutaway,lens,map}/*/spec.json',
  { import: 'default', eager: true },
);
const profiles = import.meta.glob<Profile>(
  './fixtures/references/{anatomy,stack,cutaway,lens,map}/*/profile.json',
  { import: 'default', eager: true },
);
const cutawayBacking: Readonly<Record<string, string>> = {
  facet: '[part="face"]',
  srt: '[part="sr"] rect',
  btt: '[part="bt"] rect',
  slt: '[part="sl"] rect',
  slv: '[part="sl"] rect',
};
const markedShapes =
  '[part$="-line"], [part="tk"] circle, [part="face"], [part="land"], [part="rt"], ' +
  'circle:is([part="n"], [part="c"], [part="s"]), [part="field"] rect, ' +
  '[part="lens"] rect, [part="lens"] > circle, [part="lens"] > path';

function visible(element: SVGElement): boolean {
  return !element.closest('[style*="opacity: 0;"], defs');
}

function backings(stage: SVGSVGElement, element: SVGElement, type: string): string[] {
  const panel = element.parentElement?.querySelector(':scope > rect');
  const surface = getComputedStyle(stage).backgroundColor;
  if (panel && element.localName === 'text') return [getComputedStyle(panel).fill];

  const id = element.closest('[part]')?.getAttribute('part') ?? '';
  if (type === 'lens' && (id === 'co' || id === 'co-line')) {
    const ground = stage.querySelector('[part="co-ground"] rect');
    if (!ground) throw new Error('Missing Lens callout panel');
    return [getComputedStyle(ground).fill];
  }
  const shape =
    type === 'anatomy' && /^[hb]\d+$/u.test(id)
      ? `[part="${id[0] ?? ''}"] rect`
      : type === 'cutaway'
        ? cutawayBacking[id]
        : type === 'map' && ['n', 'c', 's', 'nt', 'ct', 'st', 'rt', 'tk'].includes(id)
          ? '[part="land"]'
          : undefined;
  const background = shape ? stage.querySelector(shape) : null;
  if (!background) return [surface];
  const fill = getComputedStyle(background).fill;
  return type === 'map' ? [surface, fill] : [fill];
}

beforeAll(async () => {
  await defineCustomElements();
});
afterEach(() => {
  document.body.replaceChildren();
});

for (const [file, input] of Object.entries(cases)) {
  const profile = profiles[file.replace(/spec\.json$/u, 'profile.json')];
  if (!profile) throw new Error(`Missing held frames for ${input.type}`);
  const tag = `ki-scene-${input.type}` as ThingsTag;

  for (const [install, stylesheet] of [
    ['full', base],
    ['compact', core + sceneCss],
  ] as const) {
    for (const theme of ['onmars', 'material3']) {
      for (const scheme of ['light', 'dark']) {
        it(`${tag} ${install} ${theme} ${scheme} keeps held text and graphics over AA floors`, async () => {
          const styles = document.createElement('style');
          styles.textContent = stylesheet + material3;
          const parent = document.createElement('section');
          parent.setAttribute('data-ki-theme', theme);
          parent.setAttribute('data-ki-color-scheme', scheme);
          document.body.append(styles, parent);
          const scene = await mountThings(tag, input, parent);

          for (const [more, reduce] of [
            [false, false],
            [true, false],
            [false, true],
            [true, true],
          ]) {
            if (more) parent.setAttribute('data-ki-contrast', 'more');
            else parent.removeAttribute('data-ki-contrast');
            if (reduce) parent.setAttribute('data-ki-transparency', 'reduce');
            else parent.removeAttribute('data-ki-transparency');

            for (const time of profile.times) {
              await scene.seek(time);
              const stage = sceneStage(scene);
              const checks = new Set<string>();
              for (const mark of stage.querySelectorAll<SVGElement>(`text, ${markedShapes}`)) {
                if (!visible(mark)) continue;
                const ink = getComputedStyle(mark);
                const isText = mark.localName === 'text';
                const stroke = ink.stroke !== 'none';
                if (stroke && ink.strokeDashoffset === '1px') continue;
                const paint = stroke && !isText ? ink.stroke : ink.fill;
                for (const backing of backings(stage, mark, input.type)) {
                  const key = `${String(isText)} ${paint} ${backing}`;
                  if (checks.has(key)) continue;
                  checks.add(key);
                  expect(
                    paintContrast(paint, backing),
                    `${String(time)} ${mark.closest('[part]')?.getAttribute('part') ?? ''} ${String(more)} ${String(reduce)}`,
                  ).toBeGreaterThanOrEqual(isText ? 4.5 : 3);
                }
              }
            }
          }
        }, 12_000);
      }
    }
  }
}

it('discovers every Things reference in the contrast sweep', () => {
  expect(
    Object.values(cases)
      .map(({ type }) => type)
      .sort(),
  ).toEqual(['anatomy', 'cutaway', 'lens', 'map', 'stack']);
});
