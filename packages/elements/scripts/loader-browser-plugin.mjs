import { readFile } from 'node:fs/promises';

// Serve the emitted package verbatim. Vitest's dynamic import wrapper
// belongs to its tester frame and is unavailable in a fresh document.
export function loaderBrowserPlugin() {
  // The fixture paths requested since a test last read them, so a test learns
  // what a page asked for from the server rather than from Resource Timing.
  /** @type {string[]} */
  let requested = [];
  return {
    name: 'kimen-loader-browser-fixture',
    /** @param {{ middlewares: { use(handler: (request: import('node:http').IncomingMessage, response: import('node:http').ServerResponse, next: (error?: unknown) => void) => void): void } }} server */
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const pathname = new URL(request.url ?? '/', 'http://localhost').pathname;
        if (pathname === '/kimen-loader-fixture/requests') {
          response.setHeader('content-type', 'application/json; charset=utf-8');
          response.end(JSON.stringify(requested));
          requested = [];
          return;
        }
        if (pathname.startsWith('/kimen-loader-fixture/')) requested.push(pathname);
        const path =
          /^\/kimen-loader-fixture\/(loader\/(?:index|icons|with-dependencies|register\/ki-[\w-]+)\.js|icons\/(?:_registry\.mjs|[a-z][a-z0-9-]*\.js)|dist\/(?:index|(?:components|kimen)\/[\w.-]+)\.js)$/u.exec(
            pathname,
          )?.[1];
        if (!path) {
          next();
          return;
        }
        try {
          const module = await readFile(new URL(`../${path}`, import.meta.url));
          response.setHeader('content-type', 'text/javascript; charset=utf-8');
          response.end(module);
        } catch (error) {
          // Answer a missing file as a static server does. Passing the error on
          // makes Vite reply 500 and cover the tester page with its overlay.
          if (/** @type {NodeJS.ErrnoException} */ (error).code === 'ENOENT') {
            response.statusCode = 404;
            response.end();
            return;
          }
          next(error);
        }
      });
    },
  };
}
