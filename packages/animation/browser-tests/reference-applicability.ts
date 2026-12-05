import { server } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Shared workspace-only browser evidence.
import {
  type BrowserAssertion,
  markBrowserNotApplicable,
} from '../../elements/browser-tests/suite-applicability';

export function requireChromiumReference(context: BrowserAssertion): void {
  if (server.browser !== 'chromium') {
    markBrowserNotApplicable(context, 'chromium-capture');
  }
}
