// @spec:034-framework-wrappers
// Each wrapper registers its element from a class decorator. Angular CLI's
// optimizer treats a class decorated through tslib's `__decorate` as pure and
// drops it, with its element, when the app does not use it. The standard
// decorator emit (`__esDecorate` inside an IIFE) is a side effect it keeps, so
// an app importing three wrappers shipped every component: 1.92 MB of main.js
// against 323 kB once the package used `__decorate` (measured with an Angular
// 22 CLI production build, 2026-12-09).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const bundle = readFileSync(
  join(import.meta.dirname, '../dist/fesm2022/kimen-angular.mjs'),
  'utf8',
);
const proxies = readFileSync(join(import.meta.dirname, '../src/directives/proxies.ts'), 'utf8');

describe('angular wrapper tree-shaking', () => {
  it('S15 decorates every wrapper through __decorate, the form the Angular optimizer drops when unused', () => {
    const wrappers = [...proxies.matchAll(/^export class (Ki\w+) \{/gmu)].map(
      ([, name]) => name ?? '',
    );

    expect(wrappers.length).toBeGreaterThan(100);
    expect(bundle).not.toContain('__esDecorate');
    expect(bundle).not.toContain('_classDecorators');
    for (const name of wrappers) {
      expect(bundle).toContain(`${name} = __decorate([ProxyCmp(`);
    }
  });
});
