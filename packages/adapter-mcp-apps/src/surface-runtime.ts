/**
 * The in-document surface runtime (spec 030): the browser side esbuild bundles
 * into the self-contained `ui://` resource. It resolves the surface element and
 * hands the real window to `wireSurface`, which owns the host channel. No code
 * path here parses markup or evaluates data; the only render path is
 * `renderUiSpec` via the bridge.
 *
 * `scripts/generate-surface.mjs` composes the document's entry: it registers
 * every catalog component definition, then calls `startSurface`. This module
 * is shared with the public View entry for consumer-built documents.
 */
import type { SurfaceWindow } from './surface-wiring.js';
import { wireSurface } from './surface-wiring.js';

/**
 * The token contract's scheme selector (@kimen/tokens, "Theme and scheme
 * selection"): on the root element it forces the light or dark values of
 * every `--ki-*` token and, through the same rule of the token stylesheet,
 * the user agent's own `color-scheme`. Without it the stylesheet follows the
 * viewer's preference.
 */
const COLOR_SCHEME_ATTRIBUTE = 'data-ki-color-scheme';

/** How long the waiting placeholder may shimmer without a result (spec 163 FR-003). */
const WAITING_SHIMMER_MS = 10_000;

/**
 * The waiting placeholder (spec 163): a text-free `ki-skeleton` as the mount
 * point's only child, with the mount point marked busy, until the first full
 * paint replaces the mount point's children (spec 157 FR-002). It stops
 * shimmering after `WAITING_SHIMMER_MS` without a result, so a card whose
 * host never sends one does not promise progress forever.
 */
function showWaiting(surface: Element): void {
  surface.setAttribute('aria-busy', 'true');
  const waiting =
    customElements.get('ki-skeleton') === undefined
      ? undefined
      : document.createElement('ki-skeleton');
  waiting?.setAttribute('lines', '3');
  surface.replaceChildren(...(waiting === undefined ? [] : [waiting]));
  const still =
    waiting === undefined
      ? undefined
      : setTimeout((): void => {
          waiting.setAttribute('animated', 'false');
        }, WAITING_SHIMMER_MS);
  new MutationObserver((_records, observer): void => {
    if (waiting === undefined || !surface.contains(waiting)) {
      clearTimeout(still);
      surface.removeAttribute('aria-busy');
      observer.disconnect();
    }
  }).observe(surface, { childList: true });
}

/** Wires the document to its host and opens the MCP Apps handshake. */
export function startSurface(createBridge?: Parameters<typeof wireSurface>[2]): void {
  const surface = document.getElementById('kimen-surface') ?? document.body;
  showWaiting(surface);
  const win: SurfaceWindow = {
    addEventListener: (type, listener): void => {
      window.addEventListener(type, (event: MessageEvent): void => {
        listener(event);
      });
    },
    applyColorScheme: (scheme): void => {
      document.documentElement.setAttribute(COLOR_SCHEME_ATTRIBUTE, scheme);
    },
    // Content size for `ui/notifications/size-changed` (apps.mdx:1204-1217):
    // the document height at max-content (so a host with a flexible container
    // can grow the frame) and the viewport width, measured like the
    // reference SDK (ext-apps src/app.ts, setupSizeChangedNotifications).
    observeSize: (listener): void => {
      const html = document.documentElement;
      const measure = (): void => {
        const previous = html.style.height;
        html.style.height = 'max-content';
        const height = html.getBoundingClientRect().height;
        html.style.height = previous;
        listener(window.innerWidth, height);
      };
      measure();
      if (typeof ResizeObserver === 'function') {
        const observer = new ResizeObserver(measure);
        observer.observe(html);
        observer.observe(document.body);
      }
    },
    // The real parent, not a wrapper: the inbound check compares a message's
    // `source` against this identity.
    parent: window.parent,
  };

  wireSurface(win, surface, createBridge);
}
