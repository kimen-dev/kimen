import type { Page, Route } from 'playwright';

/** Leave intercepted requests registered until their final action has settled. */
export async function holdBrowserRoute(page: Page, pattern: RegExp, reject = false) {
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
        if (reject) await route.abort();
        else await route.continue();
        return undefined;
      })
      .catch((error: unknown) =>
        error instanceof Error && error.message.endsWith('Route is already handled!')
          ? undefined
          : { error },
      );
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
      let failure: { error: unknown } | undefined;
      for (const request of requests) {
        const result = await request;
        failure ??= result;
      }
      try {
        await page.unroute(pattern, handler);
      } catch (error) {
        if (!page.isClosed()) throw error;
      }
      if (failure && !page.isClosed()) throw failure.error;
    },
  };
}
