import { describe, expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import { parkPointer, settleEntryMotion } from './axe';
import { settledTransform } from './settled-transform';

describe('settledTransform under a stalled press transition', () => {
  // On the nightly release run WebKit held ki-fab's press transition at its
  // start value, matrix(1, 0, 0, 1, 0, 0), for longer than the poll waited
  // (S17 S18, twice in thirty runs). A paused transition is the local stand-in
  // for one that makes no progress: the pressed value is still the fact under
  // test.
  it('reads the end of a transform transition that makes no progress', () => {
    const box = document.createElement('div');
    box.style.cssText = 'inline-size: 24px; block-size: 24px; transition: transform 60s linear;';
    document.body.append(box);
    try {
      expect(getComputedStyle(box).transform).toBe('none');
      box.style.transform = 'scale(0.98)';
      const transitions = box.getAnimations();
      expect(transitions).toHaveLength(1);
      const [transition] = transitions as [Animation];
      expect(transition).toBeInstanceOf(CSSTransition);
      transition.pause();
      transition.currentTime = 0;
      expect(getComputedStyle(box).transform).toBe('matrix(1, 0, 0, 1, 0, 0)');

      expect(settledTransform(box)).toBe('matrix(0.98, 0, 0, 0.98, 0, 0)');
    } finally {
      box.remove();
    }
  });
});

describe('settleEntryMotion under a stalled animation', () => {
  // Regression for issue #105: on loaded CI runners an entry transition can
  // stick in `running` without ever resolving `finished`. The settle helper
  // must not spend its whole deadline waiting on it — the resting state is
  // the fact under test, so a stalled animation is jumped to its end state.
  it('force-finishes a stalled finite animation instead of burning the deadline', async () => {
    const box = document.createElement('div');
    box.style.cssText = 'inline-size: 24px; block-size: 24px; background: #845abe;';
    document.body.append(box);
    // Finite but far longer than the settle deadline: the local stand-in for
    // an animation that no longer makes progress.
    const stalled = box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 60_000 });
    try {
      const started = performance.now();
      await settleEntryMotion();
      const elapsed = performance.now() - started;
      expect(stalled.playState).toBe('finished');
      expect(elapsed).toBeLessThan(2_000);
    } finally {
      box.remove();
    }
  });
});

describe('parkPointer under an open modal', () => {
  // Regression for issue #105, measured root cause of the ki-dialog scan
  // timeouts: the park probe is covered by the top layer, so the hover can
  // never become actionable, and Playwright retries it for the action
  // timeout — which tracks the test budget, eating ALL of it (measured
  // 119s on a 120s test; the axe scan itself took 45ms). The helper must
  // skip the hover it already knows cannot land.
  it('skips the unactionable hover instead of eating the test budget', async () => {
    const dialog = document.createElement('dialog');
    dialog.textContent = 'top layer cover';
    document.body.append(dialog);
    dialog.showModal();
    try {
      const started = performance.now();
      await parkPointer();
      expect(performance.now() - started).toBeLessThan(3_000);
    } finally {
      dialog.close();
      dialog.remove();
    }
  });
});

describe('parkPointer after an enlarged paint capture', () => {
  // Chromium ends a capture by restoring the emulation its own DevTools session
  // set. The capture's session had set none, so the browser window went back
  // to its real size (500x809 for a 414x896 suite), the parking corner fell
  // outside it and the hover was retried for the whole test budget.
  it('keeps the size of the browser window, so the corner stays in reach', async () => {
    const browserWindow = window.parent;
    const size = () => [browserWindow.innerWidth, browserWindow.innerHeight];
    const before = size();
    await commands.captureLabelPaint({ x: 0, y: 0, width: 16, height: 16 }, 4);
    expect(size()).toEqual(before);
    const started = performance.now();
    await parkPointer();
    expect(performance.now() - started).toBeLessThan(3_000);
  });
});
