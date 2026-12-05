import { defineBrowserCommand } from '@vitest/browser-playwright';
import type { Page } from 'playwright';
import type { PaintClip } from '../browser-tests/doc-example-command.d.ts';

export async function capturePaint(page: Page, clip: PaintClip): Promise<string> {
  return (await page.screenshot({ clip, scale: 'css' })).toString('base64');
}

export const captureLabelPaint = defineBrowserCommand(async ({ page, iframe }, clip: PaintClip) => {
  const frame = await iframe.owner().boundingBox();
  if (!frame) throw new Error('The browser test frame is not visible');
  return capturePaint(page, { ...clip, x: frame.x + clip.x, y: frame.y + clip.y });
});
