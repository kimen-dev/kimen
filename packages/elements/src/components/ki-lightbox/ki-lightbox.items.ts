import { offendingScheme } from '../../utils/url-scheme';
import type { KiLightboxImage } from './ki-lightbox';

/** Internal notification for same-tree image invokers of an array-backed gallery. */
export const lightboxItemsChange = 'ki-lightbox-items-change';

export function readLightboxItems(viewer: Element): KiLightboxImage[] {
  return Array.from(viewer.querySelectorAll(':scope > ki-lightbox-item'), (item) => ({
    id: item.id,
    src: item.getAttribute('src') ?? '',
    alt: item.getAttribute('alt') ?? '',
    caption: item.getAttribute('caption') ?? undefined,
  }));
}

/** A reference resolves to exactly one usable image. */
export function lightboxItemIndex(viewer: HTMLKiLightboxElement, id: string): number {
  const items = viewer.items ?? readLightboxItems(viewer);
  let index = -1;
  for (const [position, item] of items.entries()) {
    if (item.id !== id) continue;
    if (index >= 0 || !item.src.trim() || offendingScheme(item.src) !== null) return -1;
    index = position;
  }
  return index;
}
