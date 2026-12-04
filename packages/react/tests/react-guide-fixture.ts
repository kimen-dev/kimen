import type { ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { onTestFinished } from 'vitest';

export async function mountGuideExample(
  example: ReactNode,
): Promise<{ render: (next: ReactNode) => void; surface: HTMLElement }> {
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = new URL('../../tokens/dist/css/tokens.css', import.meta.url).href;
  onTestFinished(() => {
    stylesheet.remove();
  });
  await new Promise<void>((resolve, reject) => {
    function onLoad() {
      resolve();
    }
    function onError() {
      reject(new Error('Could not load the guide token stylesheet'));
    }
    stylesheet.addEventListener('load', onLoad, { once: true });
    stylesheet.addEventListener('error', onError, { once: true });
    document.head.append(stylesheet);
  });

  const surface = document.createElement('main');
  document.body.append(surface);
  const root = createRoot(surface);
  onTestFinished(() => {
    root.unmount();
    surface.remove();
  });
  const render = (next: ReactNode) => {
    flushSync(() => {
      root.render(next);
    });
  };
  render(example);
  return { render, surface };
}
