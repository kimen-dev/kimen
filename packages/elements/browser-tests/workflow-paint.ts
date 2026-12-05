import { page } from 'vitest/browser';
import { flatParent, opacityOf, paintContrast, requiredTextContrast } from './contracts';

function isWorkflowLabel(element: HTMLElement): boolean {
  if (!element.matches('p, bdi, span[part="label"]')) return false;
  for (let ancestor = flatParent(element); ancestor; ancestor = flatParent(ancestor)) {
    if (ancestor.matches('ki-workflow, ki-workflow-node')) return true;
  }
  return false;
}

async function screenshotPixels(element: HTMLElement): Promise<ImageData> {
  const png = new Image();
  png.src = `data:image/png;base64,${await page.screenshot({ element, save: false })}`;
  await png.decode();
  const canvas = element.ownerDocument.createElement('canvas');
  canvas.width = png.naturalWidth;
  canvas.height = png.naturalHeight;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Cannot sample workflow label paint');
  context.drawImage(png, 0, 0);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

function wordRects(element: HTMLElement): DOMRect[] {
  const range = element.ownerDocument.createRange();
  const parts = [...element.childNodes].flatMap((node) =>
    node instanceof HTMLSlotElement ? node.assignedNodes({ flatten: true }) : [node],
  );
  return parts.flatMap((node) => {
    if (!(node instanceof Text)) return [];
    return [...node.data.matchAll(/\S+/gu)].flatMap(({ 0: word, index }) => {
      range.setStart(node, index);
      range.setEnd(node, index + word.length);
      return [...range.getClientRects()];
    });
  });
}

/** Prove that the ink is visibly painted and measure against the pixel under it. */
export async function verifiesWorkflowPaint(element: HTMLElement): Promise<boolean> {
  if (!isWorkflowLabel(element)) return false;
  const view = element.ownerDocument.defaultView;
  if (!view) return false;
  const { scrollX, scrollY } = view;
  const property = '-webkit-text-fill-color';
  const saved = element.style.getPropertyValue(property);
  const priority = element.style.getPropertyPriority(property);
  try {
    element.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    const withText = await screenshotPixels(element);
    const bounds = element.getBoundingClientRect();
    const words = wordRects(element);
    const style = getComputedStyle(element);
    const ink = style.getPropertyValue(property) || style.color;
    const opacity = opacityOf(element);
    const required = requiredTextContrast(style, bounds.height / element.offsetHeight);
    // Same geometry, gradient, and stacking order, with only the target ink
    // removed. Box hit testing cannot tell which of those pixels paint ink.
    element.style.setProperty(property, 'transparent', 'important');
    const withoutText = await screenshotPixels(element);
    if (withText.width !== withoutText.width || withText.height !== withoutText.height)
      return false;
    const xScale = withText.width / bounds.width;
    const yScale = withText.height / bounds.height;
    const backgrounds = new Set<string>();
    for (const word of words) {
      const left = Math.max(0, Math.floor((word.left - bounds.left) * xScale));
      const top = Math.max(0, Math.floor((word.top - bounds.top) * yScale));
      const right = Math.min(withText.width, Math.ceil((word.right - bounds.left) * xScale));
      const bottom = Math.min(withText.height, Math.ceil((word.bottom - bounds.top) * yScale));
      let hasInk = false;
      for (let y = top; y < bottom; y++) {
        for (let x = left; x < right; x++) {
          const offset = (y * withText.width + x) * 4;
          const painted = withText.data.subarray(offset, offset + 3);
          const background = withoutText.data.subarray(offset, offset + 3);
          if (painted.some((channel, i) => Math.abs(channel - (background[i] ?? channel)) >= 2)) {
            hasInk = true;
            backgrounds.add(`rgb(${background.join(',')})`);
          }
        }
      }
      if (!hasInk) return false;
    }
    // Use solid ink for the WCAG ratio so antialiased glyph edges do not
    // change the threshold. Only pixels with observed ink supply backdrops.
    return (
      backgrounds.size > 0 &&
      [...backgrounds].every((background) => paintContrast(ink, background, opacity) >= required)
    );
  } finally {
    element.style.setProperty(property, saved, priority);
    view.scrollTo({ left: scrollX, top: scrollY, behavior: 'instant' });
  }
}
