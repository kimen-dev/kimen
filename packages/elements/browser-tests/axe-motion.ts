/**
 * Upper bound on waiting for entry micro-motion, not an assertion: on expiry
 * the scan proceeds and reports whatever it sees.
 */
const ENTRY_MOTION_SETTLE_DEADLINE_MS = 4000;

/**
 * How long a running animation gets to resolve `finished` before it is
 * declared stalled and jumped to its end state. Entry micro-motion is
 * 150–600ms by token; anything still running after this grace is not
 * animating, it is stuck (issue #105).
 */
const STALLED_ANIMATION_GRACE_MS = 750;

async function nextFrame(): Promise<void> {
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

/**
 * Every animation running anywhere under document.body, shadow trees
 * included. Not document.getAnimations(): measured in this Chromium, it
 * returns nothing for an animation whose target lives in a shadow root —
 * only an element inside the shadow tree sees its own animations.
 */
function treeAnimations(): Animation[] {
  const found = new Set<Animation>();
  const collect = (element: Element): void => {
    for (const animation of element.getAnimations({ subtree: true })) {
      found.add(animation);
    }
  };
  collect(document.body);
  const walk = (node: ParentNode): void => {
    for (const element of node.querySelectorAll('*')) {
      const shadow = element.shadowRoot;
      if (shadow !== null) {
        for (const child of shadow.children) {
          collect(child);
        }
        walk(shadow);
      }
    }
  };
  walk(document.body);
  return [...found];
}

/**
 * Let entry micro-motion finish before axe reads pixels.
 *
 * The fidelity pass gave components decorative entrance animations (Art. V)
 * that fade in from opacity 0. axe multiplies that transient opacity into
 * both foreground and background, so a scan taken mid-flight reports colour
 * pairs no resting user ever sees (e.g. high-em #0a0c11 blended to #c8c8c9)
 * and fails contrast on them. The resting state is the design fact under
 * test. Indeterminate loops (ki-progress) never finish and are left out.
 */
export async function settleEntryMotion(): Promise<void> {
  const deadline = Date.now() + ENTRY_MOTION_SETTLE_DEADLINE_MS;
  // A calm streak of two checks two frames apart: an entrance triggered by a
  // late render pass can START after a first clean check, and a scan taken
  // then sees a tree fading in from opacity 0 (axe reports the blended
  // colours — e.g. "equalRatio", fg identical to bg — for a frame no
  // resting user ever sees).
  let calm = false;
  for (;;) {
    const running = treeAnimations().filter(
      (animation) =>
        animation.playState === 'running' && animation.effect?.getTiming().iterations !== Infinity,
    );
    if (Date.now() >= deadline) {
      return;
    }
    if (running.length === 0) {
      if (calm) {
        return;
      }
      calm = true;
      await nextFrame();
      await nextFrame();
      continue;
    }
    calm = false;
    // `finished` can stall forever when an animation sticks in `running`
    // (observed on loaded CI runners with the dialog's backdrop /
    // focus-shadow transitions — issue #105). Waiting out the deadline both
    // burns the test budget and still scans mid-flight, so past the grace a
    // stalled animation is jumped to its end state: the resting state is the
    // design fact under test either way. `cancel()` is the fallback for the
    // cases `finish()` rejects (playbackRate 0, infinite effect end) — for
    // an entry transition the underlying style IS the resting state.
    await Promise.race([
      Promise.allSettled(running.map((animation) => animation.finished)),
      new Promise((resolve) =>
        setTimeout(
          resolve,
          Math.min(STALLED_ANIMATION_GRACE_MS, Math.max(0, deadline - Date.now())),
        ),
      ),
    ]);
    for (const animation of running) {
      if (animation.playState === 'running') {
        try {
          animation.finish();
        } catch {
          animation.cancel();
        }
      }
    }
    await nextFrame();
  }
}
