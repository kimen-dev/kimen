interface Lock {
  holders: number;
  restore: () => void;
}

const locks = new WeakMap<Document, Lock>();

/** Freeze the root scroller, keeping the room its scrollbar takes. */
function freeze(doc: Document): () => void {
  const root = doc.documentElement;
  const view = doc.defaultView;
  if (!view) return () => undefined;
  const styled = root.hasAttribute('style');
  const locked = new Map([
    ['overflow-x', 'hidden'],
    ['overflow-y', 'hidden'],
  ]);
  const scrollbar = view.innerWidth - root.clientWidth;
  if (scrollbar > 0) {
    if (view.CSS.supports('scrollbar-gutter', 'stable')) locked.set('scrollbar-gutter', 'stable');
    else {
      const padding = view.getComputedStyle(root).paddingInlineEnd;
      locked.set('padding-inline-end', `calc(${padding} + ${String(scrollbar)}px)`);
    }
  }
  const authored = [...locked].map(([name, value]) => {
    const previous = {
      name,
      value: root.style.getPropertyValue(name),
      priority: root.style.getPropertyPriority(name),
    };
    root.style.setProperty(name, value, 'important');
    return previous;
  });
  return () => {
    for (const { name, value, priority } of authored) {
      if (value) root.style.setProperty(name, value, priority);
      else root.style.removeProperty(name);
    }
    if (!styled && !root.getAttribute('style')) root.removeAttribute('style');
  };
}

/** Stops the page behind a modal from scrolling until every holder has let go. */
export function lockPageScroll(doc: Document): () => void {
  const lock = locks.get(doc) ?? { holders: 0, restore: freeze(doc) };
  locks.set(doc, lock);
  lock.holders += 1;
  let held = true;
  return () => {
    if (!held) return;
    held = false;
    lock.holders -= 1;
    if (lock.holders > 0) return;
    lock.restore();
    locks.delete(doc);
  };
}
