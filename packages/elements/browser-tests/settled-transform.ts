/**
 * The transform an element settles on while its current state holds.
 *
 * A press starts a transform transition. On the nightly release run WebKit
 * held one at its start value, matrix(1, 0, 0, 1, 0, 0), for longer than the
 * poll waited (ki-fab S17 S18), although the press itself had already
 * painted its active background. Measured, not waited out, like
 * `settleAnimations`: the element's own transform transitions jump to their
 * end before the read, so the value is the one its current state asks for.
 * A state that styles no transform still reads 'none'.
 */
export function settledTransform(element: Element): string {
  for (const animation of element.getAnimations()) {
    if (animation instanceof CSSTransition && animation.transitionProperty === 'transform') {
      animation.finish();
    }
  }
  return getComputedStyle(element).transform;
}
