import type { ComponentType } from 'react';

import { canonicalGenUiViews } from './genui-registry.js';

/** The canonical buttons expose the Control host that an overlay can decorate. */
export function isOverlayControl(component: unknown): boolean {
  if (typeof component !== 'function') return false;
  const tag = canonicalGenUiViews.get(component as ComponentType<never>);
  return tag === 'ki-button' || tag === 'ki-icon-button';
}
