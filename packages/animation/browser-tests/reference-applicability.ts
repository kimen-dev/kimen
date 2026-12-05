import { server } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Shared workspace-only browser evidence.
import {
  type BrowserAssertion,
  markBrowserNotApplicable,
} from '../../elements/browser-tests/suite-applicability';

export function requireChromiumReference(context: BrowserAssertion): void {
  if (server.browser !== 'chromium') {
    markBrowserNotApplicable(
      context,
      'The authored capture records Chromium geometry and paint. Gallery screenshots use references for each engine.',
    );
  }
}
