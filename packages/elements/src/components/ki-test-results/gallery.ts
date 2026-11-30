import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  html: `<ki-test-results runner="vitest" suites='[{"name":"Chart scales","duration":52,"tests":[{"name":"rounds ticks","status":"passed","duration":10},{"name":"caps the series at 8","status":"failed","duration":42,"error":{"message":"AssertionError","expected":"8","received":"10","stack":"at palette (src/charts/palette.ts:14:10)\\nat runTest (node_modules/vitest/runner.js:81:12)"}},{"name":"draws 3D projections","status":"skipped"}]}]'></ki-test-results>
<ki-test-results heading="Empty test run" suites="[]"></ki-test-results>`,
} satisfies VisualGallery;
