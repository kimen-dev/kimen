import { page } from 'vitest/browser';

type Pixel = readonly [red: number, green: number, blue: number, alpha: number];

/**
 * Read the pixels an element paints, in CSS pixels from its top left corner.
 * WebKit hit-tests content that a rounded ancestor clips, so a clip can only be
 * checked on the paint.
 */
export async function paintedPixels(
  element: HTMLElement,
): Promise<(x: number, y: number) => Pixel> {
  const image = new Image();
  image.src = `data:image/png;base64,${await page.screenshot({ element, save: false })}`;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Unable to read the painted pixels');
  context.drawImage(image, 0, 0);
  const scale = canvas.width / element.getBoundingClientRect().width;
  return (x, y) => {
    const { data } = context.getImageData(Math.round(x * scale), Math.round(y * scale), 1, 1);
    return [data[0] ?? 0, data[1] ?? 0, data[2] ?? 0, data[3] ?? 0];
  };
}
