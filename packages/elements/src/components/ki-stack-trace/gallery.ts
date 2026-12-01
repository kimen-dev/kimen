import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  html: `<ki-stack-trace trace="Error: Failed to save
    at save (src/actions/save.ts:34:2)
    at run (node:internal/task:2:5)
    at runTest (node_modules/vitest/runner.js:81:12)"></ki-stack-trace>`,
  prepare: (wrapper: HTMLElement) => {
    const trace = wrapper.querySelector('ki-stack-trace');
    if (trace) trace.resolveFrameHref = ({ line }) => `/source/save.ts#L${String(line)}`;
    return Promise.resolve();
  },
} satisfies VisualGallery;
