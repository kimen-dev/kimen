import type { Page, Route } from 'playwright';

/** Leave intercepted requests registered until their final action has settled. */
export async function holdBrowserRoute(page: Page, pattern: RegExp) {
  const held = Promise.withResolvers<undefined>();
  const started = Promise.withResolvers<string>();
  const requests: Promise<{ error: unknown } | undefined>[] = [];
  let requested = false;
  const handler = async (route: Route) => {
    requested = true;
    started.resolve(route.request().url());
    const request = held.promise
      .then(async () => {
        await route.continue();
        return undefined;
      })
      .catch((error: unknown) => ({ error }));
    requests.push(request);
    await request;
  };
  await page.route(pattern, handler);

  return {
    get requested() {
      return requested;
    },
    started: started.promise,
    async release() {
      held.resolve(undefined);
      try {
        for (const request of requests) {
          const result = await request;
          if (result && !page.isClosed()) throw result.error;
        }
      } finally {
        await page.unroute(pattern, handler);
      }
    },
  };
}
