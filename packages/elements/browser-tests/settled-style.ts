/**
 * The computed style an element settles on while its current state holds.
 *
 * A state change can start a CSS transition, and a read taken right after it
 * sees the transition's start value. Emulating reduced motion does not rule
 * that out: WebKit applies the emulation to shadow roots already mounted
 * only after a delay, and on the v0.15.0 release run it read a held
 * ki-button's fill at rest while its ink and edge, which do not fade, were
 * pressed. Measured, not waited out, like `settledTransform`: the element's
 * own CSS transitions jump to their end before the read. CSS animations keep
 * running; an infinite one has no end to jump to.
 */
export function settledStyle(element: Element): CSSStyleDeclaration {
  for (const animation of element.getAnimations()) {
    if (animation instanceof CSSTransition) {
      animation.finish();
    }
  }
  return getComputedStyle(element);
}
