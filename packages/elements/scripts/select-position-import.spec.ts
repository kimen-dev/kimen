// @spec:005-ki-select
import type { Route } from 'playwright';
import { expect, it, vi } from 'vitest';
import config from '../vitest.browser.config.ts';

type RouteHandler = (route: Route) => Promise<void>;
type Command = (context: { page: object }) => Promise<unknown>;
const commands = config.test?.browser?.commands as Record<string, Command>;

async function holdImport(continueRoute: () => Promise<void>) {
  let intercept: RouteHandler | undefined;
  const page = {
    route: (_pattern: RegExp, handler: RouteHandler) => {
      intercept = handler;
    },
    unroute: vi.fn(),
    isClosed: () => false,
  };
  await commands['holdSelectPositionImport']?.({ page });
  if (!intercept) throw new Error('positioning route was not registered');
  const handled = intercept({
    request: () => ({ url: () => 'http://localhost/ki-select-managed-position.js' }),
    continue: continueRoute,
  } as unknown as Route);
  return { page, handled, release: () => commands['releaseSelectPositionImport']?.({ page }) };
}

it('S32 drains an intercepted import before removing its route', async () => {
  let markStarted: () => void = () => undefined;
  let finish: () => void = () => undefined;
  const started = new Promise<void>((resolve) => {
    markStarted = resolve;
  });
  const continued = new Promise<void>((resolve) => {
    finish = resolve;
  });
  const { page, handled, release } = await holdImport(() => {
    markStarted();
    return continued;
  });
  const released = release();
  try {
    await started;
    expect(page.unroute).not.toHaveBeenCalled();
  } finally {
    finish();
    await Promise.all([handled, released]);
  }
  expect(page.unroute).toHaveBeenCalledOnce();
  await release();
  expect(page.unroute).toHaveBeenCalledOnce();
});

it('S32 finishes cleanup when the browser has already handled the route', async () => {
  const { page, handled, release } = await holdImport(async () => {
    throw new Error('route.continue: Route is already handled!');
  });
  await expect(Promise.all([handled, release()])).resolves.toBeDefined();
  expect(page.unroute).toHaveBeenCalledOnce();
});
