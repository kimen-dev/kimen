import tokensCss from '@kimen/tokens/css?raw';
import { beforeAll, expect, inject, it } from 'vitest';
import { commands } from 'vitest/browser';
import { defineCustomElement as definePopover } from '../dist/components/ki-popover.js';
import { defineCustomElement as defineTooltip } from '../dist/components/ki-tooltip.js';

declare module 'vitest' {
  interface ProvidedContext {
    overlayDeviceScale: number;
  }
}

const browserCommands = commands as unknown as {
  captureOverlayFixture: () => Promise<string>;
  emulateColorScheme: (scheme: 'light' | 'dark' | null) => Promise<void>;
  emulateReducedMotion: (motion: 'reduce' | null) => Promise<void>;
};

const layouts = {
  top: { edge: 'bottom', vertical: true, outward: 1 },
  bottom: { edge: 'top', vertical: true, outward: -1 },
  start: { edge: 'right', vertical: false, outward: 1 },
  end: { edge: 'left', vertical: false, outward: -1 },
} as const;
type Placement = keyof typeof layouts;
const offsets = [0, 0.25, 0.3, 0.5];
const tags = ['ki-tooltip', 'ki-popover'] as const;
type OverlayTag = (typeof tags)[number];

beforeAll(() => {
  const style = document.createElement('style');
  style.textContent = tokensCss;
  document.head.append(style);
  defineTooltip();
  definePopover();
});

async function mount(fixture: HTMLElement, tag: OverlayTag, placement: Placement, offset: number) {
  fixture.innerHTML =
    tag === 'ki-tooltip'
      ? `<ki-tooltip label="Arrow sample" placement="${placement}">
          <button id="arrow-trigger" type="button">Trigger</button>
        </ki-tooltip>`
      : `<button id="arrow-trigger" type="button">Trigger</button>
        <ki-popover for="arrow-trigger" label="Arrow sample" placement="${placement}">
          Arrow sample<br />Arrow sample
        </ki-popover>`;

  const host = fixture.querySelector<HTMLElement>(tag);
  const trigger = fixture.querySelector<HTMLButtonElement>('#arrow-trigger');
  if (!host || !trigger) throw new Error('Missing overlay fixture');
  const anchor = tag === 'ki-tooltip' ? host : trigger;
  anchor.style.cssText = `position:absolute; inset:${String(104 + offset)}px auto auto ${String(140 + offset)}px;`;

  const part = tag === 'ki-tooltip' ? 'tooltip' : 'surface';
  const surface = () => host.shadowRoot?.querySelector<HTMLElement>(`[part="${part}"]`);
  await expect.poll(surface).toBeInstanceOf(HTMLElement);
  if (tag === 'ki-tooltip') {
    trigger.focus();
  } else {
    // Use distinct ink to track the popover stroke at both shoulders.
    host.style.setProperty('--ki-popover-border', '#0f0');
    (host as HTMLElement & { open: boolean }).open = true;
  }

  const bubble = surface();
  const arrow = bubble?.querySelector<HTMLElement>('.arrow');
  if (!bubble || !arrow) throw new Error(`Missing ${tag} bubble or arrow`);
  await expect.poll(() => bubble.matches(':popover-open')).toBe(true);
  await expect
    .poll(
      () =>
        bubble.classList.contains(`placement-${placement}`) ||
        bubble.getAttribute('data-side') === placement,
    )
    .toBe(true);
  return { bubble, arrow };
}

async function readPixels() {
  const png = new Image();
  png.src = `data:image/png;base64,${await browserCommands.captureOverlayFixture()}`;
  await png.decode();
  const canvas = document.createElement('canvas');
  canvas.width = png.naturalWidth;
  canvas.height = png.naturalHeight;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Cannot decode overlay screenshot');
  context.drawImage(png, 0, 0);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

function colorAt({ data, width, height }: ImageData, x: number, y: number) {
  if (x < 0 || x >= width || y < 0 || y >= height) throw new Error('Sample outside fixture');
  const start = (y * width + x) * 4;
  return data.subarray(start, start + 3);
}

for (const scheme of ['light', 'dark'] as const) {
  for (const tag of tags) {
    it.each(Object.keys(layouts) as Placement[])(
      `${tag} %s has a continuous arrow join in ${scheme} mode`,
      async (placement) => {
        const scale = inject('overlayDeviceScale');
        expect(window.devicePixelRatio).toBeCloseTo(scale, 5);
        const fixture = document.createElement('div');
        fixture.id = 'overlay-arrow-fixture';
        fixture.style.cssText =
          'position:relative; width:320px; height:224px; background:#f0f; direction:ltr;';
        document.body.append(fixture);

        try {
          await browserCommands.emulateReducedMotion('reduce');
          await browserCommands.emulateColorScheme(scheme);
          for (const offset of offsets) {
            const { bubble, arrow } = await mount(fixture, tag, placement, offset);
            const pixels = await readPixels();
            expect(pixels.width).toBe(320 * scale);
            expect(pixels.height).toBe(224 * scale);

            const origin = fixture.getBoundingClientRect();
            const surface = bubble.getBoundingClientRect();
            const pointer = arrow.getBoundingClientRect();
            const { edge, vertical, outward } = layouts[placement];
            const join = surface[edge] - (vertical ? origin.top : origin.left);
            const center = vertical
              ? pointer.left + pointer.width / 2 - origin.left
              : pointer.top + pointer.height / 2 - origin.top;
            const crossPixel = Math.floor(center * scale);
            const sample = (row: number, cross = crossPixel) =>
              vertical ? colorAt(pixels, cross, row) : colorAt(pixels, row, cross);
            const fill = sample(Math.floor((join - outward * 4) * scale));
            expect([...fill]).not.toEqual([255, 0, 255]);
            const tolerance = Math.max(...fill) * 0.05;
            const tip = pointer[edge] - (vertical ? origin.top : origin.left);

            // Sweep across the bubble edge into the arrow at device-pixel
            // resolution. A dark fill gets the same relative tolerance.
            const start = Math.floor((join - 2) * scale);
            const end = Math.floor((join + 2) * scale);
            for (let row = start; row <= end; row++) {
              const difference = Math.max(
                ...Array.from(sample(row), (value, channel) =>
                  Math.abs(value - (fill[channel] ?? 0)),
                ),
              );
              const location = `${tag}, ${placement}, ${scheme}, DPR ${String(scale)}, offset ${String(offset)}, row ${String(row)}`;
              expect(difference, location).toBeLessThanOrEqual(tolerance);

              // The diamond's 45-degree sides meet the silhouette at one
              // cross-axis pixel per pixel of distance from the tip.
              const position = (row + 0.5) / scale;
              if (tag === 'ki-popover' && (position - join) * outward >= 0) {
                const width = Math.abs(tip - position);
                for (const direction of [-1, 1]) {
                  const shoulder = Math.floor((center + direction * width) * scale);
                  const span = Math.ceil(2 * scale);
                  const hasStroke = Array.from({ length: span * 2 + 1 }, (_, i) => {
                    const [red = 0, green = 0, blue = 0] = sample(row, shoulder - span + i);
                    return green - Math.max(red, blue);
                  }).some((green) => green > 16);
                  expect(hasStroke, `${location}, shoulder ${String(direction)}`).toBe(true);
                }
              }
            }

            // The arrow's stroke ends in the bubble's outline and never runs on
            // into the fill. Up to 2 CSS px inside the outline, across the
            // arrow and 2 CSS px past each shoulder, no pixel carries more
            // stroke ink than the outline paints in that row away from the
            // arrow (the outline may land a device pixel off its layout box).
            if (tag === 'ki-popover') {
              const ink = (row: number, cross: number) => {
                const [red = 0, green = 0, blue = 0] = sample(row, cross);
                return green - Math.max(red, blue);
              };
              const outline = Number.parseFloat(getComputedStyle(bubble).borderTopWidth);
              const inner = join - outward * outline;
              const first = Math.ceil((outward > 0 ? inner - 2 : inner) * scale);
              const last = Math.floor((outward > 0 ? inner : inner + 2) * scale) - 1;
              const half = (vertical ? pointer.width : pointer.height) / 2;
              const from = Math.floor((center - half - 2) * scale);
              const to = Math.ceil((center + half + 2) * scale);
              const references = [-1, 1].map((side) =>
                Math.floor((center + side * (half + 6)) * scale),
              );
              expect(last).toBeGreaterThanOrEqual(first);
              for (let row = first; row <= last; row++) {
                const own = Math.max(0, ...references.map((cross) => ink(row, cross)));
                for (let cross = from; cross <= to; cross++) {
                  const location = `${tag}, ${placement}, ${scheme}, DPR ${String(scale)}, offset ${String(offset)}, inside row ${String(row)}, cross ${String(cross)}`;
                  expect(ink(row, cross), location).toBeLessThanOrEqual(own + 16);
                }
              }
            }
          }
        } finally {
          fixture.remove();
          await Promise.all([
            browserCommands.emulateColorScheme(null),
            browserCommands.emulateReducedMotion(null),
          ]);
        }
      },
    );
  }
}
