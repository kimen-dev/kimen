function addAncestors(element: Element, nodes: Set<Node>): void {
  let node: Node | null = element;
  while (node && !nodes.has(node)) {
    nodes.add(node);
    if (node instanceof Element && node.assignedSlot) {
      addAncestors(node.assignedSlot, nodes);
    }
    node = node instanceof ShadowRoot ? node.host : node.parentNode;
  }
}

/** Watch the two ancestor chains so moving an external trigger also repositions the popup. */
export function trackOverlayPosition(
  popup: HTMLElement,
  trigger: Element,
  view: Window,
  update: () => void,
  detached: () => void,
  observeClippedLayout = false,
): () => void {
  let frame: number | undefined;
  let movement: IntersectionObserver | undefined;
  let visibility: IntersectionObserver | undefined;
  let clipped = false;
  let needsUpdate = false;
  let previousBounds: DOMRectReadOnly | undefined;
  let animationTimer: number | undefined;
  let animations = new Set<Animation>();
  const anchorAncestors = new Set<Node>();
  const motionEvents = ['transitionstart', 'animationstart'];

  function watchVisibility(): void {
    if (!observeClippedLayout || visibility) return;
    // The fitted observer can miss position changes at a constant clipped
    // ratio. Open overlays also listen for layout and motion in that state.
    visibility = new IntersectionObserver(
      ([entry]) => {
        if (!entry || !visibility) return;
        const partlyVisible = entry.intersectionRatio > 0 && entry.intersectionRatio < 1;
        if (partlyVisible !== clipped) {
          clipped = partlyVisible;
          watchAncestors();
        }
      },
      { root: trigger.ownerDocument, threshold: [Number.EPSILON, 1] },
    );
    visibility.observe(trigger);
  }

  // A root fitted to the trigger turns motion into an intersection change,
  // including reflow that leaves the trigger, panel and viewport sizes intact.
  function watchMovement(bounds = trigger.getBoundingClientRect(), threshold = 1): void {
    previousBounds = bounds;
    movement?.disconnect();
    const root = trigger.ownerDocument;
    const { clientWidth, clientHeight } = root.documentElement;
    const rootMargin = [
      -bounds.top,
      bounds.right - clientWidth,
      bounds.bottom - clientHeight,
      -bounds.left,
    ]
      .map((inset) => `${String(inset)}px`)
      .join(' ');
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry || observer !== movement) return;
        const { x, y } = entry.boundingClientRect;
        if (x !== bounds.x || y !== bounds.y) {
          schedule();
        } else if (threshold === 0 && entry.intersectionRatio > 0) {
          watchMovement();
        } else if (threshold === 1 && entry.intersectionRatio < 1) {
          // A clipped trigger can start below a full intersection. Use its
          // actual ratio, or wait for visibility if it is entirely clipped.
          watchVisibility();
          watchMovement(bounds, entry.intersectionRatio);
        }
      },
      threshold === 0 ? { root, threshold: Number.EPSILON } : { root, rootMargin, threshold },
    );
    movement = observer;
    observer.observe(trigger);
  }

  function schedule(): void {
    needsUpdate = true;
    requestFrame();
  }

  function requestFrame(): void {
    frame ??= view.requestAnimationFrame(() => {
      frame = undefined;
      const bounds = trigger.getBoundingClientRect();
      if (
        needsUpdate ||
        bounds.x !== previousBounds?.x ||
        bounds.y !== previousBounds.y ||
        bounds.width !== previousBounds.width ||
        bounds.height !== previousBounds.height
      ) {
        needsUpdate = false;
        watchMovement(bounds);
        update();
      }
      if (hasRunningAnimation()) requestFrame();
    });
  }

  function hasRunningAnimation(): boolean {
    for (const animation of animations) {
      if (animation.playState === 'running') return true;
    }
    return false;
  }

  function scanAnimations(): void {
    const active = new Set<Animation>();
    for (const node of anchorAncestors) {
      if (!(node instanceof Element)) continue;
      for (const animation of node.getAnimations()) {
        const effect = animation.effect;
        if (effect instanceof KeyframeEffect && effect.target === node) active.add(animation);
      }
    }
    const changed =
      active.size !== animations.size || [...active].some((item) => !animations.has(item));
    animations = active;
    // Sample a new or removed effect even if it already stopped running.
    if (changed || hasRunningAnimation()) requestFrame();
  }

  function onMotionStart(event: Event): void {
    if (event.target instanceof Element && anchorAncestors.has(event.target)) {
      scanAnimations();
    }
  }

  const sizes = new ResizeObserver(schedule);
  sizes.observe(trigger);
  sizes.observe(popup);
  view.addEventListener('resize', schedule);
  view.addEventListener('scroll', schedule, { capture: true, passive: true });

  let ancestors = new Set<Node>();
  const tree = new MutationObserver((records) => {
    // A probe, a changing option list or another sibling is not a reparent.
    const moved = records.some((record) =>
      Array.from(record.removedNodes).some((node) => ancestors.has(node)),
    );
    if (!moved) {
      if (clipped && records.some(({ target }) => !popup.contains(target))) schedule();
      return;
    }
    if (
      !trigger.isConnected ||
      !popup.isConnected ||
      trigger.ownerDocument !== popup.ownerDocument
    ) {
      detached();
      return;
    }
    watchAncestors();
    watchMovement();
    update();
  });

  function unwatchAncestors(): void {
    tree.disconnect();
    if (animationTimer !== undefined) view.clearInterval(animationTimer);
    animationTimer = undefined;
    animations.clear();
    for (const node of ancestors) {
      if (node instanceof ShadowRoot) {
        node.removeEventListener('scroll', schedule, true);
      }
      if (node instanceof Document || node instanceof ShadowRoot) {
        for (const event of motionEvents) node.removeEventListener(event, onMotionStart, true);
      }
    }
  }

  function watchAncestors(): void {
    unwatchAncestors();
    anchorAncestors.clear();
    addAncestors(trigger, anchorAncestors);
    ancestors = new Set(anchorAncestors);
    addAncestors(popup, ancestors);
    for (const node of ancestors) {
      // Scroll doesn't compose out of a shadow root.
      if (node instanceof ShadowRoot) {
        node.addEventListener('scroll', schedule, { capture: true, passive: true });
      }
      if (clipped && (node instanceof Document || node instanceof ShadowRoot)) {
        for (const event of motionEvents) node.addEventListener(event, onMotionStart, true);
      }
      tree.observe(
        node,
        clipped && (node instanceof Document || node instanceof ShadowRoot)
          ? { subtree: true, attributes: true, characterData: true, childList: true }
          : { childList: true },
      );
    }
    if (clipped) {
      // Element.animate() has no CSS start event. Discover effects on this
      // chain at a bounded cadence and read geometry only on a motion signal.
      scanAnimations();
      animationTimer = view.setInterval(scanAnimations, 50);
    }
  }

  watchAncestors();
  watchMovement();
  return () => {
    unwatchAncestors();
    movement?.disconnect();
    movement = undefined;
    visibility?.disconnect();
    visibility = undefined;
    sizes.disconnect();
    view.removeEventListener('resize', schedule);
    view.removeEventListener('scroll', schedule, true);
    if (frame !== undefined) {
      view.cancelAnimationFrame(frame);
    }
  };
}
