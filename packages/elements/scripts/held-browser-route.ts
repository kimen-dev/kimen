import type { Page, Route } from 'playwright';

/** Leave intercepted requests registered until their final action has settled. */
export async function holdBrowserRoute(page: Page, pattern: RegExp) {
  let releaseRequests: () => void = () => undefined;
  let reportRequest: (url: string) => void = () => undefined;
  const held = new Promise<void>((resolve) => {
    releaseRequests = resolve;
  });
  const started = new Promise<string>((resolve) => {
    reportRequest = resolve;
  });
  const requests: Promise<{ error: unknown } | undefined>[] = [];
  let requested = false;
  const handler = async (route: Route) => {
    requested = true;
    reportRequest(route.request().url());
    const request = held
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
    started,
    async release() {
      releaseRequests();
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
