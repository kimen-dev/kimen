import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  html: '<div style="margin-block-end: 1rem"><ki-show-more lines="2">The billing rollout is complete. All three regions are serving the new release. The smoke checks passed and the support team has the updated runbook. The release report contains timestamps, owners and the rollback procedure.</ki-show-more></div><div style="margin-block-end: 1rem"><ki-show-more lines="2" open>The billing rollout is complete. All three regions are serving the new release. The smoke checks passed and the support team has the updated runbook. The release report contains timestamps, owners and the rollback procedure.</ki-show-more></div><div style="margin-block-end: 1rem"><ki-show-more>All checks passed.</ki-show-more></div><div style="margin-block-end: 1rem"><ki-show-more variant="code">Checking services\nBilling API: ready\nWorkers: ready\nDatabase: ready\nCache: ready\nSearch: ready\nAudit: ready\nDeployment complete</ki-show-more></div>',
  width: 500,
} satisfies VisualGallery;
