import { trackBrowserCalls } from './ssr-browser-apis.mjs';

// Every batch runs serially. The fetch guard is installed only for the
// duration of the component render, including inside the compiled route.
export async function observeSsrBatch(renderToString, requests) {
  const responses = [];
  for (const { input, options } of requests) {
    const calls = new Set();
    const restores = [];
    const fetch = globalThis.fetch;
    let fetchAttempts = 0;
    let result;
    let errors;
    globalThis.fetch = () => {
      fetchAttempts += 1;
      throw new Error('Documented examples must not fetch during server rendering');
    };
    try {
      const { html, diagnostics, components } = await renderToString(input, {
        ...options,
        beforeHydrate(document) {
          trackBrowserCalls(document, calls, restores);
        },
      });
      result = { html, diagnostics, components };
    } catch (error) {
      errors = error.errors?.map(({ messageText }) => messageText.split('\n')[0]) ?? [
        error.message,
      ];
    } finally {
      globalThis.fetch = fetch;
      for (const restore of restores.reverse()) restore();
    }
    responses.push({ result, errors, browserCalls: [...calls], fetchAttempts });
  }
  return responses;
}
