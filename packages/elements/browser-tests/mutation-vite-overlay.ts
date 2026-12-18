// Mutation sandbox only: when Vite shows its error overlay (an import the
// sandbox build did not produce), fail the test with the overlay's message
// instead of the click timeout the overlay would otherwise cause.
import { afterEach, beforeEach } from 'vitest';

function overlayText(): string | undefined {
  // The orchestrator page, not the test frame, hosts the overlay.
  const documents = [document, window.parent.document, window.top?.document];
  const overlay = documents
    .map((candidate) => candidate?.querySelector('vite-error-overlay'))
    .find((found) => found != null);
  return overlay
    ? (overlay.shadowRoot?.textContent ?? '(empty overlay)').slice(0, 3000)
    : undefined;
}

beforeEach(() => {
  const text = overlayText();
  if (text) throw new Error(`Vite overlay before the test: ${text}`);
});

afterEach(() => {
  const text = overlayText();
  if (text) throw new Error(`Vite overlay after the test: ${text}`);
});
