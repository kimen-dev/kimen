import { setTimeout } from 'node:timers/promises';
import type { Page, Route } from 'playwright';

const PROBE_HEADER = 'x-kimen-held-route';
const PROBE_DEADLINE_MS = 5_000;
let probes = 0;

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
  probes += 1;
  const probe = `/__kimen-held-route-probe__/${probes}`;
  const matches = (url: URL): boolean => url.pathname === probe || pattern.test(url.href);
  const handler = async (route: Route) => {
    if (new URL(route.request().url()).pathname === probe) {
      await route.fulfill({ status: 204, headers: { [PROBE_HEADER]: '1' } });
      return;
    }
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
  await page.route(matches, handler);
  try {
    await waitUntilIntercepted(page, probe);
  } catch (error) {
    await page.unroute(matches, handler);
    throw error;
  }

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
        await page.unroute(matches, handler);
      } catch (error) {
        if (!page.isClosed()) throw error;
      }
      if (failure && !page.isClosed()) throw failure.error;
    },
  };
}

// page.route() can resolve before the browser intercepts new requests; the
// Vitest provider probes its own routes for this reason (vitest#8339). A
// request made in that gap reaches the server unseen, and a test that waits
// for it hangs until its timeout. Fetch the probe until this route answers it.
async function waitUntilIntercepted(page: Page, probe: string): Promise<void> {
  const deadline = Date.now() + PROBE_DEADLINE_MS;
  while (Date.now() < deadline) {
    const intercepted = await page
      .evaluate(
        ([url, header]) =>
          fetch(url, { cache: 'no-store' }).then(
            (response) => response.headers.has(header),
            () => false,
          ),
        [probe, PROBE_HEADER] as const,
      )
      .catch(() => false);
    if (intercepted) return;
    await setTimeout(10);
  }
  throw new Error(`The browser did not intercept ${probe} within ${PROBE_DEADLINE_MS} ms`);
}
