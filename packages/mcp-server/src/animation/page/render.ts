import { registerScenes } from 'kimen:animation-elements';

import { sceneEase } from '../../../../animation/src/player/scene-theme.js';

import type { PreparedExport } from '../input.js';
import type { Timeline } from '../timeline.js';
import { loadThemeFonts } from './fonts.js';
import { beginEncoding, encodeStill, finishEncoding } from './video-encoder.js';

type SceneInput = Pick<PreparedExport['scenes'][number], 'tag' | 'locale' | 'spec'>;
interface SceneElement extends HTMLElement {
  autoplay: boolean;
  controls: boolean;
  loop: boolean;
  locale: string;
  motion: 'full';
  spec: string;
  seek(seconds: number): Promise<void>;
}

let elements: SceneElement[] = [];
let timeline: Timeline | undefined;
let ease = sceneEase('');

function show(index: number, outgoing?: number, opacity = 1): SceneElement {
  elements.forEach((element, scene) => {
    element.style.visibility = scene === index || scene === outgoing ? 'visible' : 'hidden';
    element.style.opacity = scene === index ? String(opacity) : '1';
  });
  const scene = elements[index];
  if (!scene) throw new Error('The active scene is missing from the page.');
  return scene;
}

async function setup(inputs: readonly SceneInput[]): Promise<{ hold: number; fade: number }> {
  await loadThemeFonts();
  registerScenes();
  elements = await Promise.all(
    inputs.map(async ({ tag, locale, spec }) => {
      const element = document.createElement(tag) as SceneElement;
      if (typeof element.seek !== 'function')
        throw new Error(`The packaged scene ${tag} is missing.`);
      Object.assign(element.style, { position: 'absolute', inset: '0', visibility: 'hidden' });
      Object.assign(element, {
        autoplay: false,
        loop: false,
        controls: false,
        motion: 'full',
        locale,
        spec: JSON.stringify(spec),
      });
      const mounted = new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error(`The scene ${tag} did not render.`));
        }, 4000);
        element.addEventListener(
          'ki-step',
          () => {
            clearTimeout(timeout);
            resolve();
          },
          { once: true },
        );
      });
      document.body.append(element);
      await mounted;
      return element;
    }),
  );
  const styles = getComputedStyle(document.documentElement);
  const hold = Number.parseFloat(styles.getPropertyValue('--ki-scene-hold'));
  const transition = styles.getPropertyValue('--ki-scene-transition').trim();
  const fade = Number.parseFloat(transition) / (transition.endsWith('ms') ? 1000 : 1);
  ease = sceneEase(styles.getPropertyValue('--ki-scene-easing').trim());
  return {
    hold: hold >= 0 && hold <= 10 ? hold : 1.4,
    fade: fade >= 0 && fade <= 10 ? fade : 0.45,
  };
}

function setTimeline(plan: Timeline): void {
  timeline = plan;
}

async function still(scene: number, time: number): Promise<void> {
  await show(scene).seek(time);
}

async function render(time: number): Promise<void> {
  if (!timeline) throw new Error('The export timeline is missing.');
  const index = timeline.scenes.findLastIndex(({ start, fade }) => time >= start - fade - 1e-8);
  const scene = timeline.scenes[index];
  if (!scene) throw new Error('The export timeline is empty.');
  if (time < scene.start && scene.fade > 0) {
    const progress = Math.max(0, 1 + (time - scene.start) / scene.fade);
    const previous = timeline.scenes[index - 1];
    await elements[index - 1]?.seek(previous?.duration ?? 0);
    await show(index, index - 1, ease(progress)).seek(0);
    return;
  }
  await still(index, Math.min(scene.duration, Math.max(0, time - scene.start)));
}

export const renderer = {
  setup,
  setTimeline,
  still,
  render,
  beginEncoding,
  encodeStill,
  finishEncoding,
};
Object.assign(globalThis, { kimenRenderer: renderer });
