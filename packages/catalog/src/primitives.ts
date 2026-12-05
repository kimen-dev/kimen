import type { catalogData } from './generated/catalog.js';
import { catalogStructure } from './generated/catalog-structure.js';

export * from './primitive-policy.js';

type Scalar = boolean | number | string;

// The structure is typed as any `Catalog`; its `div` entry is the whole
// generated one, so it has the literal type `catalogData` gives it.
const divProps = (catalogStructure.components as typeof catalogData.components).div.props;

/** A validated layout value, or the declared default when absent or unknown. */
function layoutValue(
  name: 'align' | 'direction' | 'gap' | 'justify',
  props: Readonly<Record<string, Scalar>>,
): string {
  const constraint = divProps[name];
  const value = props[name];
  return typeof value === 'string' && (constraint.values as readonly string[]).includes(value)
    ? value
    : constraint.default;
}

/** Writes one style property through the CSSOM, only when it changes. */
function setStyle(element: Element, property: string, value: string): void {
  const style = (element as HTMLElement).style as CSSStyleDeclaration | undefined;
  if (style !== undefined && style.getPropertyValue(property) !== value) {
    style.setProperty(property, value);
  }
}

/**
 * The layout of a `div` (D4, D5): flex layout through the CSSOM, the gap as
 * the named spacing token. Every value is one of the closed enums (an
 * unknown one falls back to the default), so nothing spec-shaped reaches a
 * CSS value beyond a validated token step.
 */
function applyLayout(element: Element, props: Readonly<Record<string, Scalar>>): void {
  setStyle(element, 'display', 'flex');
  setStyle(element, 'flex-direction', layoutValue('direction', props));
  setStyle(element, 'gap', `var(--ki-space-${layoutValue('gap', props)})`);
  setStyle(element, 'align-items', layoutValue('align', props));
  setStyle(element, 'justify-content', layoutValue('justify', props));
  setStyle(element, 'flex-wrap', props['wrap'] === true ? 'wrap' : 'nowrap');
}

/**
 * What the renderer pins on a freshly created native element (D6): an image
 * is sent without a referrer and never overflows its container. The agent
 * cannot set or override any of it (none is a declared prop).
 */
export function pinNative(element: Element, tag: string): void {
  if (tag === 'img') {
    element.setAttribute('referrerpolicy', 'no-referrer');
    setStyle(element, 'max-inline-size', '100%');
    setStyle(element, 'block-size', 'auto');
  }
}

/**
 * Writes the props of a native layout element and reports whether it did:
 * a `div`'s props are layout, written through the CSSOM, never as
 * attributes. Every other primitive's props are plain attributes, written
 * by the caller.
 */
export function writeNativeLayout(
  element: Element,
  tag: string,
  props: Readonly<Record<string, Scalar>>,
): boolean {
  if (tag !== 'div') {
    return false;
  }
  const layout = props['data-ki-block-layout'];
  if (typeof layout === 'string') {
    element.setAttribute('data-ki-block-layout', layout);
    for (const name of [
      'display',
      'flex-direction',
      'gap',
      'align-items',
      'justify-content',
      'flex-wrap',
    ]) {
      (element as HTMLElement).style.removeProperty(name);
    }
  } else {
    element.removeAttribute('data-ki-block-layout');
    applyLayout(element, props);
  }
  return true;
}
