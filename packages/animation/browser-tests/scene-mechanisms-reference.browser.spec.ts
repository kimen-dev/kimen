import { expect, it } from 'vitest';
import { commands } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser paint comparator.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser font fixture.
import fontUrl from '../../tokens/fonts/InstrumentSansVariable.woff2?url';
import { sceneSchedule } from '../src/contracts/scene-definition.js';
import { stepEnd } from '../src/player/player-clock.js';
import { caption } from './fixture.js';
import { mountScene, stage, stylesheet, tokenCss } from './mechanisms-browser.js';
import { cases } from './mechanisms-cases.js';

import { compareReference, type PaintRecord } from './mechanisms-reference.js';

const captured = import.meta.glob<readonly PaintRecord[]>(
  './fixtures/references/{flow,cycle,exchange,causal-chain,funnel}/*/captured/step-*.json',
  { import: 'default', eager: true },
);

for (const { descriptor, define, input, profile, directory } of cases) {
  it.skipIf(!navigator.userAgent.includes('Chrome/'))(
    `matches the authored ${descriptor.name} step ends`,
    async (context) => {
      const frames = profile.times.map(
        (_, index) => captured[`${directory}/captured/step-${String(index).padStart(2, '0')}.json`],
      );
      if (frames.every((frame) => frame === undefined) && !(await commands.referenceGateArmed())) {
        context.skip('Reference capture pending on a browser-capable checkout');
        return;
      }
      expect(frames).not.toContain(undefined);
      const schedule = sceneSchedule(descriptor, input.data);
      const tag = `ki-scene-${descriptor.id}`;
      stylesheet(tokenCss + `${tag} { --ki-scene-font-body: "Instrument Sans"; }`);
      const font = new FontFace('Instrument Sans', `url(${fontUrl})`, { weight: '100 900' });
      document.fonts.add(await font.load());
      define();
      const scene = await mountScene(descriptor.id, input);
      scene.lang = profile.locale;
      try {
        for (const [index, frame] of frames.entries()) {
          if (!frame) throw new Error('Missing captured frame');
          await scene.seek(stepEnd(schedule, index));
          expect(caption(scene)).toBe(input.say[index]);
          const live = scenePaintRecords(stage(scene)) as PaintRecord[];
          compareReference(descriptor.id, index, live, frame, frames[0] ?? []);
        }
      } finally {
        document.body.replaceChildren();
        document.fonts.delete(font);
      }
    },
  );
}
