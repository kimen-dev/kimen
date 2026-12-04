// @spec:304-elements-internal-dependencies
import coreCss from '@kimen/tokens/css/core?raw';
import numberInputCss from '@kimen/tokens/css/ki-number-input?raw';
import tokensCss from '@kimen/tokens/css?raw';
import { assert, expect, it } from 'vitest';

const registrations = {
  'per-tag registration': `
    import { defineCustomElement } from '/kimen-loader-fixture/dist/components/ki-number-input.js';
    defineCustomElement();
  `,
  defineWithDependencies: `
    import { defineWithDependencies } from '/kimen-loader-fixture/loader/with-dependencies.js';
    await defineWithDependencies(['ki-number-input']);
  `,
};

type FixtureWindow = Window & { finishRegistration: () => void };

function register(realm: FixtureWindow, source: string): Promise<void> {
  const script = realm.document.createElement('script');
  script.type = 'module';
  script.textContent = `${source}\nwindow.finishRegistration();`;
  return new Promise((resolve, reject) => {
    realm.finishRegistration = resolve;
    function onError() {
      reject(new Error('Could not load registration'));
    }
    script.addEventListener('error', onError, { once: true });
    realm.document.head.append(script);
  });
}

const steppers = [
  { label: 'Increase Seats', name: 'plus', paths: ['M5 12h14', 'M12 5v14'] },
  { label: 'Decrease Seats', name: 'minus', paths: ['M5 12h14'] },
];

function readGlyph(realm: Window, input: HTMLElement, label: string) {
  const button = input.shadowRoot?.querySelector(`button[aria-label="${label}"]`);
  const icon = button?.querySelector('ki-icon');
  const svg = icon?.shadowRoot?.querySelector('svg');
  if (!icon || !svg?.querySelector('path')) return undefined;

  const { width, height } = svg.getBoundingClientRect();
  const paths = Array.from(svg.querySelectorAll('path'), (path) => {
    const { stroke, strokeWidth, strokeOpacity, visibility } = realm.getComputedStyle(path);
    return { geometry: path.getAttribute('d'), stroke, strokeWidth, strokeOpacity, visibility };
  });
  return { name: icon.name, width, height, paths };
}

it.each(Object.entries(registrations))(
  'S1: paints both stepper glyphs with split CSS and %s',
  async (_name, source) => {
    // Every registration path starts with an empty registry and its own styles.
    const frame = document.createElement('iframe');
    document.body.append(frame);
    try {
      const realm = frame.contentWindow as FixtureWindow;
      expect(realm.customElements.get('ki-icon')).toBeUndefined();
      const styles = realm.document.createElement('style');
      styles.textContent = `${coreCss}\n${numberInputCss}`;
      realm.document.head.append(styles);
      await register(realm, source);

      const input = realm.document.createElement('ki-number-input');
      input.label = 'Seats';
      input.value = 3;
      input.steppers = true;
      realm.document.body.append(input);

      const splitGlyphs = [];
      for (const { label, name, paths } of steppers) {
        const glyph = () => readGlyph(realm, input, label);
        await expect.poll(glyph).toBeDefined();
        const paint = glyph();
        assert.isDefined(paint, label);
        expect(paint.name, label).toBe(name);
        expect(paint.width, label).toBeGreaterThan(0);
        expect(paint.height, label).toBeGreaterThan(0);
        expect(
          paint.paths.map(({ geometry }) => geometry),
          label,
        ).toEqual(paths);
        for (const { stroke, strokeWidth, strokeOpacity, visibility } of paint.paths) {
          expect(stroke, label).not.toMatch(/^(?:none|transparent|rgba\([^)]*, 0\))$/u);
          expect(Number.parseFloat(strokeWidth), label).toBeGreaterThan(0);
          expect(Number(strokeOpacity), label).toBeGreaterThan(0);
          expect(visibility, label).toBe('visible');
        }
        splitGlyphs.push(paint);
      }

      styles.textContent = tokensCss;
      expect(steppers.map(({ label }) => readGlyph(realm, input, label))).toEqual(splitGlyphs);
      expect(realm.customElements.get('ki-dialog')).toBeUndefined();
    } finally {
      frame.remove();
    }
  },
);
