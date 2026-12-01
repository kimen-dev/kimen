import { expect, it } from 'vitest';
import { commands } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser paint comparator.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import fontUrl from '../../tokens/fonts/InstrumentSansVariable.woff2?url';
import { type IdeaSpec, mountIdea, stageSvg, stylesheet } from './ideas-fixture.js';

type Geometry = 'x' | 'y' | 'width' | 'height' | 'cx' | 'cy' | 'd';

interface Paint {
  readonly part: string;
  readonly kind: string;
  readonly geometry: Partial<Record<Geometry, string>>;
  readonly text?: string | null;
}

interface Landmark {
  readonly part: string;
  readonly referencePart?: string;
  readonly kind: string;
  readonly geometry: readonly Geometry[];
}

const captures = import.meta.glob<Paint[]>('./fixtures/references/*/*/captured/step-*.json', {
  import: 'default',
  eager: true,
});

export function compareIdeaReference(
  input: IdeaSpec,
  reference: string,
  frames: readonly (readonly Landmark[])[],
): void {
  it.skipIf(!navigator.userAgent.includes('Chrome/'))(
    `preserves the captured ${input.type} content and geometry at each beat end`,
    async (context) => {
      const prefix = `./fixtures/references/${input.type}/${reference}/captured/`;
      if (
        !Object.keys(captures).some((key) => key.startsWith(prefix)) &&
        !(await commands.referenceGateArmed())
      ) {
        context.skip('Reference capture pending on a browser-capable checkout');
        return;
      }
      stylesheet(base + `ki-scene-${input.type} { --ki-scene-font-body: "Instrument Sans"; }`);
      const font = new FontFace('Instrument Sans', `url(${fontUrl})`, { weight: '100 900' });
      document.fonts.add(await font.load());
      try {
        const scene = await mountIdea(input);
        expect(frames).toHaveLength(input.say.length);
        for (const [index, landmarks] of frames.entries()) {
          const key = `${prefix}step-${String(index).padStart(2, '0')}.json`;
          const expected = captures[key];
          expect(expected?.length, key).toBeGreaterThan(0);
          await scene.goToStep(index);
          const actual = scenePaintRecords(stageSvg(scene)) as Paint[];
          for (const { part, referencePart = part, kind, geometry } of landmarks) {
            const from = expected?.find(
              (record) => record.part === referencePart && record.kind === kind,
            );
            const to = actual.find((record) => record.part === part && record.kind === kind);
            if (!from || !to) throw new Error(`Missing reference landmark ${part} in ${key}`);
            expect(to.text).toBe(from.text);
            for (const prop of geometry) {
              expect(to.geometry[prop], `${part} ${prop} at cue ${String(index + 1)}`).toBe(
                from.geometry[prop],
              );
            }
          }
        }
      } finally {
        document.fonts.delete(font);
      }
    },
  );
}
