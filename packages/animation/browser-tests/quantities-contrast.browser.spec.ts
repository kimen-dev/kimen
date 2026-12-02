import { afterEach, expect, it } from 'vitest';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture.
import { sceneSvgTextMeasurements } from '../../elements/browser-tests/contracts.js';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture asset.
import base from '../../tokens/dist/css/tokens.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture asset.
import core from '../../tokens/dist/css/core.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture asset.
import material3 from '../../tokens/dist/css/tokens.material3.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture asset.
import sceneCss from '../../tokens/dist/css/ki-scene.css?raw';
import { examples } from './quantities-examples.js';
import { mountQuantities, stageSvg } from './quantities-fixture.js';

import { paintedOver, ratio } from './quantities-paint.js';

function graphicBackdrops(svg: SVGSVGElement, part: string, surface: string): string[] {
  const underlay = part.startsWith('river-')
    ? part.replaceAll('river-', 'city-')
    : part.startsWith('pitch-lines-')
      ? part.replaceAll('pitch-lines-', 'pitch-')
      : /^(city|block|house|pitch)-/u.test(part)
        ? part
        : undefined;
  const shape = underlay ? svg.querySelector(`[part="${underlay}"]`) : null;
  if (!shape) return [surface];
  const paint = getComputedStyle(shape);
  const fill = paintedOver(paint.fill, surface, Number(paint.fillOpacity) * Number(paint.opacity));
  // The river crosses the city's edge. Its full stroke needs contrast against both fills.
  return [surface, fill];
}

function controlContrast(scene: HTMLElement, backdrop: string, more: boolean): void {
  const caption = scene.shadowRoot?.querySelector('[part="caption"]');
  const controls = scene.shadowRoot?.querySelector('[part="controls"]');
  const timeline = controls?.querySelector('[part="timeline"]');
  const buttons = controls?.querySelectorAll('button');
  if (!caption || !controls || !timeline || !buttons?.length)
    throw new Error('Missing playback controls');
  const boundary = more ? 4.5 : 3;
  expect(ratio(getComputedStyle(caption).color, backdrop, 1), 'caption').toBeGreaterThanOrEqual(
    more ? 7 : 4.5,
  );
  for (const button of buttons) {
    if (button.disabled) continue;
    const paint = getComputedStyle(button);
    const fill = paintedOver(paint.backgroundColor, backdrop, 1);
    const name = button.getAttribute('aria-label') ?? '';
    if (button.parentElement === controls) {
      expect(button.querySelector('svg path')).not.toBeNull();
      const icon = button.querySelector('svg');
      if (!icon) throw new Error(`Missing playback icon for ${name}`);
      expect(ratio(getComputedStyle(icon).stroke, fill, 1), name).toBeGreaterThanOrEqual(
        more ? 7 : 4.5,
      );
      expect(ratio(paint.borderBlockStartColor, fill, 1), name).toBeGreaterThanOrEqual(boundary);
      expect(ratio(paint.borderBlockStartColor, backdrop, 1), name).toBeGreaterThanOrEqual(
        boundary,
      );
    } else {
      const dot = getComputedStyle(button, '::before');
      expect(dot.content).toBe('""');
      expect(Number.parseFloat(dot.inlineSize), name).toBeGreaterThan(0);
      const selected = button.getAttribute('aria-current') === 'step';
      expect(ratio(dot.backgroundColor, fill, 1), name).toBeGreaterThanOrEqual(
        selected ? 4.5 : boundary,
      );
    }
  }
  // Range pseudo-elements have different CSSOM support across the engines.
  // Read the resolved colors used in both vendors' actual track rules.
  const track = getComputedStyle(timeline);
  const probe = document.createElement('span');
  probe.hidden = true;
  controls.append(probe);
  try {
    const paint = (name: string) => {
      const value = track.getPropertyValue(name).trim();
      expect(value, name).not.toBe('');
      // Resolve e.g. light-dark() against the slider's active color scheme.
      probe.style.color = '';
      probe.style.color = value;
      expect(probe.style.color, name).not.toBe('');
      return getComputedStyle(probe).color;
    };
    expect(
      ratio(paint('--_track-border'), backdrop, 1),
      'Timeline boundary',
    ).toBeGreaterThanOrEqual(boundary);
    expect(
      ratio(paint('--_track-fill'), paint('--_track-bg'), 1),
      'Timeline progress',
    ).toBeGreaterThanOrEqual(boundary);
  } finally {
    probe.remove();
  }
}

afterEach(() => {
  document.body.replaceChildren();
});

for (const { id, define, input, profile } of examples) {
  for (const [install, stylesheet] of [
    ['full', base],
    ['compact', core + sceneCss],
  ] as const) {
    for (const theme of ['onmars', 'material3']) {
      for (const scheme of ['light', 'dark']) {
        it(`${id} ${install} ${theme} ${scheme} keeps held text and graphics over their contrast floors`, {
          // Each scale level contains detailed SVG geometry; leave time to
          // measure every held frame in all three modes under CI sharding.
          timeout: id === 'scale-ladder' ? 60_000 : 15_000,
        }, async () => {
          define();
          const styles = document.createElement('style');
          styles.textContent = stylesheet + material3;
          const parent = document.createElement('section');
          parent.style.backgroundColor = 'var(--ki-surface-base)';
          parent.setAttribute('data-ki-theme', theme);
          parent.setAttribute('data-ki-color-scheme', scheme);
          document.body.append(styles, parent);
          const scene = await mountQuantities(`ki-scene-${id}`, input, parent);
          for (const mode of ['standard', 'more-contrast', 'reduced-transparency']) {
            if (mode === 'more-contrast') parent.setAttribute('data-ki-contrast', 'more');
            else parent.removeAttribute('data-ki-contrast');
            if (mode === 'reduced-transparency')
              parent.setAttribute('data-ki-transparency', 'reduce');
            else parent.removeAttribute('data-ki-transparency');
            const more = mode === 'more-contrast';
            for (const [step, time] of profile.times.entries()) {
              await scene.seek(time);
              const svg = stageSvg(scene);
              const backdrop = getComputedStyle(svg).backgroundColor;
              const viewport = svg.getBoundingClientRect();
              controlContrast(scene, getComputedStyle(parent).backgroundColor, more);
              const measureText = sceneSvgTextMeasurements(svg);
              for (const node of svg.querySelectorAll<SVGGraphicsElement>(
                'text, circle, path, rect',
              )) {
                const owner = node.closest('[part]');
                if (!owner || node.closest('defs, marker')) continue;
                const ink = getComputedStyle(node);
                const opacity = Number(getComputedStyle(owner).opacity);
                const bounds = node.getBoundingClientRect();
                if (
                  opacity < 0.01 ||
                  bounds.right < viewport.left ||
                  bounds.left > viewport.right ||
                  bounds.bottom < viewport.top ||
                  bounds.top > viewport.bottom
                )
                  continue;
                const part = owner.getAttribute('part') ?? '';
                const label = `${mode} ${String(time)} ${part} ${node.localName}`;
                if (node instanceof SVGTextElement) {
                  const accented = part === 'co' || part === 't1' || (part === 'n' && step === 3);
                  expect(measureText(node).ratio, label).toBeGreaterThanOrEqual(
                    more && !accented ? 7 : 4.5,
                  );
                } else if (node.localName === 'path' && ink.stroke !== 'none') {
                  if (
                    Number(ink.strokeOpacity) > 0 &&
                    Number.parseFloat(ink.strokeDashoffset) !== 1
                  ) {
                    for (const backing of graphicBackdrops(svg, part, backdrop)) {
                      expect(
                        ratio(ink.stroke, backing, opacity * Number(ink.strokeOpacity)),
                        label,
                      ).toBeGreaterThanOrEqual(3);
                    }
                  }
                } else if (
                  bounds.width > 0 &&
                  bounds.height > 0 &&
                  ink.fill !== 'none' &&
                  !owner.querySelector('text') &&
                  !owner.getAttribute('part')?.startsWith('city-')
                ) {
                  expect(ratio(ink.fill, backdrop, opacity), label).toBeGreaterThanOrEqual(3);
                }
              }
            }
          }
        });
      }
    }
  }
}
