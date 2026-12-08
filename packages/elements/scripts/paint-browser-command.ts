import { defineBrowserCommand } from '@vitest/browser-playwright';
import type { CDPSession, Page } from 'playwright';
import type { PaintClip } from '../browser-tests/doc-example-command.d.ts';

const paintSessions = new WeakMap<Page, Promise<CDPSession>>();

export async function capturePaint(page: Page, clip: PaintClip, scale = 1): Promise<string> {
  if (scale === 1 || page.context().browser()?.browserType().name() !== 'chromium') {
    return (await page.screenshot({ clip, scale: 'css' })).toString('base64');
  }

  let pending = paintSessions.get(page);
  if (!pending) {
    pending = page.context().newCDPSession(page);
    paintSessions.set(page, pending);
  }
  const session = await pending;
  const { cssVisualViewport, contentSize, cssContentSize } =
    await session.send('Page.getLayoutMetrics');
  // Chromium ends a capture by restoring the emulation this session set. With
  // none set, it would drop the viewport Playwright emulates on its own session.
  const viewport = page.viewportSize();
  if (viewport) {
    await session.send('Emulation.setDeviceMetricsOverride', {
      ...viewport,
      deviceScaleFactor: contentSize.width / cssContentSize.width,
      mobile: false,
    });
  }
  // Ask Chromium to rasterize more device pixels per CSS pixel. Clipping at
  // the default density can leave small SVG strokes represented only by AA.
  const { data } = await session.send('Page.captureScreenshot', {
    format: 'png',
    clip: {
      ...clip,
      x: clip.x + cssVisualViewport.pageX,
      y: clip.y + cssVisualViewport.pageY,
      scale: (scale * cssContentSize.width) / contentSize.width,
    },
  });
  return data;
}

export const captureLabelPaint = defineBrowserCommand(
  async ({ page, iframe }, clip: PaintClip, scale?: number) => {
    const frame = await iframe.owner().boundingBox();
    if (!frame) throw new Error('The browser test frame is not visible');
    return capturePaint(page, { ...clip, x: frame.x + clip.x, y: frame.y + clip.y }, scale);
  },
);
