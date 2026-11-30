# ki-test-results

Review automated test totals, failures and grouped results.

```html
<ki-test-results runner="vitest"
  suites='[{"name":"Chart scales","tests":[{"name":"caps the axis","status":"failed","error":{"message":"Expected 8, received 10"}},{"name":"rounds ticks","status":"passed"}]}]'>
</ki-test-results>
```

```js
report.addEventListener('ki-rerun-failed', () => rerunFailedTests());
```
