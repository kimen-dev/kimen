import { expect, it } from 'vitest';

import analogy from '../src/components/ki-scene-analogy/gallery.js';
import mythFact from '../src/components/ki-scene-myth-fact/gallery.js';
import network from '../src/components/ki-scene-network/gallery.js';
import stockFlow from '../src/components/ki-scene-stock-flow/gallery.js';
import whatIf from '../src/components/ki-scene-what-if/gallery.js';
import { sceneSchedule } from '../src/contracts/scene-definition.js';
import { PlayerClock } from '../src/player/player-clock.js';
import { definition as analogyScene } from '../src/scenes/analogy.js';
import { definition as mythFactScene } from '../src/scenes/myth-fact.js';
import { definition as networkScene } from '../src/scenes/network.js';
import { definition as stockFlowScene } from '../src/scenes/stock-flow.js';
import { definition as whatIfScene } from '../src/scenes/what-if.js';

it.each([
  ['analogy', analogy, analogyScene],
  ['myth-fact', mythFact, mythFactScene],
  ['network', network, networkScene],
  ['stock-flow', stockFlow, stockFlowScene],
  ['what-if', whatIf, whatIfScene],
] as const)('%s prepares both gallery panels as fixed frames', async (id, gallery, scene) => {
  const json = /<script type="application\/json">([^<]+)<\/script>/u.exec(gallery.html)?.[1];
  if (!json) throw new Error(`Missing ${id} gallery spec`);
  const spec = JSON.parse(json) as { data: unknown };
  const schedule = sceneSchedule(scene.descriptor, spec.data);
  const opening = new PlayerClock(schedule, { hold: 0, tempo: 1 });
  const closing = new PlayerClock(schedule, { hold: 0, tempo: 1 });
  const bind = (clock: PlayerClock) => ({
    pause: () => {
      clock.pause();
    },
    seek: (time: number) => clock.seek(time),
    goToStep: (index: number) => clock.goToStep(index),
  });
  const panels = [bind(opening), bind(closing)];
  const wrapper = {
    querySelector: () => panels[1],
    querySelectorAll: () => panels,
  } as unknown as HTMLElement;

  await gallery.prepare(wrapper);
  const expectedOpening = { time: 0, index: 0, playing: false };
  const expectedClosing = {
    time: schedule.duration,
    index: schedule.steps.length - 1,
    playing: false,
  };
  for (const stamp of [0, 16, 32, 48]) {
    opening.sample(stamp);
    closing.sample(stamp);
    expect(opening.frame()).toEqual(expectedOpening);
    expect(closing.frame()).toEqual(expectedClosing);
  }
});
